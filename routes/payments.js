const express = require('express');
const router = express.Router();
const { CheckLogin, CheckRole } = require('../utils/authHandler');
const paymentSchema = require('../schemas/payments');
const orderSchema = require('../schemas/orders');

router.get(
  '/',
  CheckLogin,
  CheckRole(['admin']),
  async function (req, res) {
    try {
      let list = await paymentSchema
        .find({ isDeleted: false })
        .populate('order')
        .populate('user', 'username email')
        .sort({ createdAt: -1 });
      res.send(list);
    } catch (err) {
      res.status(400).send({ message: err.message });
    }
  }
);

router.get('/mine', CheckLogin, async function (req, res) {
  try {
    let list = await paymentSchema
      .find({ user: req.user._id, isDeleted: false })
      .populate('order')
      .sort({ createdAt: -1 });
    res.send(list);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

router.get('/:id', CheckLogin, async function (req, res) {
  try {
    let p = await paymentSchema
      .findOne({ _id: req.params.id, isDeleted: false })
      .populate('order')
      .populate('user', 'username email');
    if (!p) {
      res.status(404).send({ message: 'NOT FOUND' });
      return;
    }
    if (req.user.role.name !== 'admin' && String(p.user._id) !== String(req.user._id)) {
      res.status(403).send('ban khong co quyen');
      return;
    }
    res.send(p);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

router.post('/', CheckLogin, async function (req, res) {
  try {
    let order = await orderSchema.findOne({
      _id: req.body.order,
      isDeleted: false,
    });
    if (!order) {
      res.status(404).send({ message: 'order khong ton tai' });
      return;
    }
    if (String(order.user) !== String(req.user._id) && req.user.role.name !== 'admin') {
      res.status(403).send('ban khong co quyen');
      return;
    }
    let pendingAt = new Date();
    let doc = new paymentSchema({
      order: order._id,
      user: order.user,
      method: req.body.method || 'cod',
      status: req.body.status || 'pending',
      transactionId: req.body.transactionId || '',
      providerResponse: req.body.providerResponse,
      pendingAt,
    });
    await doc.save();
    await doc.populate('order');
    res.send(doc);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

router.put(
  '/:id',
  CheckLogin,
  CheckRole(['admin']),
  async function (req, res) {
    try {
      let body = req.body;
      if (body.status === 'paid') {
        body.paidAt = new Date();
      }
      if (body.status === 'failed') {
        body.failedAt = new Date();
      }
      if (body.status === 'refunded') {
        body.refundedAt = new Date();
      }
      let updated = await paymentSchema.findOneAndUpdate(
        { _id: req.params.id, isDeleted: false },
        body,
        { new: true }
      )
        .populate('order')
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

router.delete('/:id', CheckLogin, CheckRole(['admin']), async function (req, res) {
  try {
    let p = await paymentSchema.findOne({ _id: req.params.id, isDeleted: false });
    if (!p) {
      res.status(404).send({ message: 'NOT FOUND' });
      return;
    }
    p.isDeleted = true;
    await p.save();
    res.send(p);
  } catch (err) {
    res.status(400).send({ message: err.message });
  }
});

module.exports = router;
