const express = require('express');
let router = express.Router();
let slugify = require('slugify');
let productSchema = require('../schemas/products');
let inventorySchema = require('../schemas/inventories');
let mongoose = require('mongoose');

// 1. LẤY DANH SÁCH SẢN PHẨM (GET ALL)
router.get('/', async (req, res) => {
    try {
        let queries = req.query;
        let minQ = queries.min ? queries.min : 0;
        let result = await productSchema.find({
            isDeleted: false,
            price: { $gte: minQ }
        }).populate({ path: 'category', select: 'name' });
        
        res.status(200).send(result);
    } catch (error) {
        res.status(500).send({ message: "Lỗi Server khi lấy danh sách", error: error.message });
    }
});

// 2. LẤY CHI TIẾT SẢN PHẨM (GET BY ID)
router.get('/:id', async (req, res) => {
    try {
        let result = await productSchema.findOne({
            isDeleted: false,
            _id: req.params.id
        });
        if (result) {
            res.status(200).send(result);
        } else {
            res.status(404).send({ message: "Sản phẩm không tồn tại hoặc đã bị xóa" });
        }
    } catch (error) {
        res.status(500).send({ message: "ID không hợp lệ hoặc lỗi hệ thống" });
    }
});

// 3. THÊM SẢN PHẨM MỚI (POST - SỬ DỤNG TRANSACTION)
router.post('/', async (req, res) => {
    let session = await mongoose.startSession();
    session.startTransaction();
    try {
        let sku = req.body.sku || `SKU-${Date.now().toString(36).toUpperCase()}`;
        let newProduct = new productSchema({
            sku,
            title: req.body.title,
            slug: slugify(req.body.title, { replacement: '-', lower: false }),
            description: req.body.description,
            category: req.body.category,
            images: req.body.images,
            price: req.body.price,
            volumeMl: req.body.volumeMl,
            isHot: req.body.isHot,
            tags: req.body.tags,
        });

        await newProduct.save({ session });
        
        // Tự động tạo kho cho sản phẩm mới
        let newInventory = new inventorySchema({
            product: newProduct._id,
            stock: 0
        });
        await newInventory.save({ session });

        await session.commitTransaction();
        session.endSession();
        
        res.status(201).send({ message: "Tạo sản phẩm và kho thành công!", data: newProduct });
    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        res.status(400).send({ message: "Lỗi khi tạo sản phẩm", error: error.message });
    }
});

// 4. CẬP NHẬT SẢN PHẨM (PUT)
router.put('/:id', async (req, res) => {
    try {
        let result = await productSchema.findOne({
            isDeleted: false,
            _id: req.params.id
        });

        if (result) {
            let keys = Object.keys(req.body);
            for (const key of keys) {
                result[key] = req.body[key];
            }

            // Nếu cập nhật tiêu đề, tự động cập nhật lại Slug cho đẹp URL
            if (req.body.title) {
                result.slug = slugify(req.body.title, { replacement: '-', lower: false });
            }

            await result.save();
            // CHỐT HẠ: Trả về dữ liệu để Postman không bị treo
            res.status(200).send({ message: "Cập nhật thành công!", data: result });
        } else {
            res.status(404).send({ message: "ID NOT FOUND" });
        }
    } catch (error) {
        res.status(500).send({ message: "Lỗi khi cập nhật sản phẩm", error: error.message });
    }
});

// 5. XÓA MỀM SẢN PHẨM (DELETE)
router.delete('/:id', async (req, res) => {
    try {
        let result = await productSchema.findOne({
            isDeleted: false,
            _id: req.params.id
        });

        if (result) {
            result.isDeleted = true;
            await result.save();
            // CHỐT HẠ: Thông báo cho Postman biết là đã xong
            res.status(200).send({ message: "Xóa sản phẩm thành công (Soft Delete)" });
        } else {
            res.status(404).send({ message: "Sản phẩm không tồn tại hoặc đã xóa trước đó" });
        }
    } catch (error) {
        res.status(500).send({ message: "Lỗi khi thực hiện lệnh xóa" });
    }
});

module.exports = router;