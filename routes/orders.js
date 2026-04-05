const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { CheckLogin, CheckRole } = require('../utils/authHandler');
const orderSchema = require('../schemas/orders');
const productSchema = require('../schemas/products');
const inventorySchema = require('../schemas/inventories');

router.get(
  '/',
  CheckLogin,
  async function (req, res) {
    try {
      let filter = { isDeleted: false };
      let user = req.user;
      if (user.role.name !== 'admin') {
        filter.user = user._id;
      }
      let list = await orderSchema
        .find(filter)
        .populate('user', 'username email fullName')
        .populate('items.product')
        .sort({ createdAt: -1 });
      res.send(list);
    } catch (err) {
      res.status(400).send({ message: err.message });
    }
  }
);

router.get('/:id', CheckLogin, async function (req, res) {
  try {
    let order = await orderSchema
      .findOne({ _id: req.params.id, isDeleted: false })
      .populate('user', 'username email fullName')
      .populate('items.product');
    if (!order) {
      res.status(404).send({ message: 'NOT FOUND' });
      return;
    }
    let orderUserId = order.user._id || order.user;
    if (req.user.role.name !== 'admin' && String(orderUserId) !== String(req.user._id)) {
      res.status(403).send('ban khong co quyen');
      return;
    }
    res.send(order);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

router.post('/', CheckLogin, async function (req, res) {
  let session = await mongoose.startSession();
  session.startTransaction();
  try {
    let itemsInput = req.body.items;
    if (!itemsInput || !itemsInput.length) {
      await session.abortTransaction();
      await session.endSession();
      res.status(400).send({ message: 'items bat buoc' });
      return;
    }
    let builtItems = [];
    for (let line of itemsInput) {
      let product = await productSchema.findOne({
        _id: line.product,
        isDeleted: false,
      }).session(session);
      if (!product) {
        throw new Error('san pham khong ton tai');
      }
      let inv = await inventorySchema.findOne({ product: product._id }).session(session);
      let qty = line.quantity || 1;
      if (!inv || inv.stock < qty) {
        throw new Error('khong du hang: ' + product.title);
      }
      let unitPrice = product.price;
      builtItems.push({
        product: product._id,
        quantity: qty,
        unitPrice,
        optionsNote: line.optionsNote || '',
      });
      inv.stock -= qty;
      inv.soldCount = (inv.soldCount || 0) + qty;
      await inv.save({ session });
    }
    let totalAmount = builtItems.reduce(function (sum, x) {
      return sum + x.unitPrice * x.quantity;
    }, 0);
    let doc = new orderSchema({
      user: req.user._id,
      items: builtItems,
      totalAmount,
      pickupNote: req.body.pickupNote || '',
      status: req.body.status || 'pending',
    });
    await doc.save({ session });
    await doc.populate('items.product');
    await session.commitTransaction();
    await session.endSession();
    res.send(doc);
  } catch (err) {
    await session.abortTransaction();
    await session.endSession();
    res.status(400).send({ message: err.message });
  }
});

router.put(
  '/:id',
  CheckLogin,
  CheckRole(['admin']),
  async function (req, res) {
    try {
      let updated = await orderSchema.findOneAndUpdate(
        { _id: req.params.id, isDeleted: false },
        req.body,
        { new: true }
      )
        .populate('items.product')
        .populate('user', 'username email');
      if (!updated) {
        res.status(404).send({ message: 'NOT FOUND' });
        return;
      }
      res.send(updated);
    } catch (err) {
      res.status(400).send({ message: err.message });
    }
  }
);

router.delete('/:id', CheckLogin, async function (req, res) {
  try {
    let order = await orderSchema.findOne({
      _id: req.params.id,
      isDeleted: false,
    });
    if (!order) {
      res.status(404).send({ message: 'NOT FOUND' });
      return;
    }
    if (req.user.role.name !== 'admin' && String(order.user) !== String(req.user._id)) {
      res.status(403).send('ban khong co quyen');
      return;
    }
    order.isDeleted = true;
    order.status = 'cancelled';
    await order.save();
    res.send(order);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

module.exports = router;
