require('dotenv').config();
/*
  Project: Cua hang do uong (cua-hang-do-uong)
  Phan model gợi ý:
  - Thanh vien 1 (8 model): user, role, category, product, inventory, cart, order, payment
  - Thanh vien tiep theo: moi nguoi 1 model (vi du: message, promotion, branch, review...)
  CRUD + auth + phan quyen + upload (routes/uploads) duoc giu trong cau truc Express hien tai.
*/
var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
let mongoose = require('mongoose')

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');

var app = express();


app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', indexRouter);
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/categories', require('./routes/categories'));
app.use('/api/v1/products', require('./routes/products'));
app.use('/api/v1/roles', require('./routes/roles'));
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/carts', require('./routes/carts'));
app.use('/api/v1/upload', require('./routes/uploads'));
app.use('/api/v1/message', require('./routes/message'));
app.use('/api/v1/orders', require('./routes/orders'));
app.use('/api/v1/payments', require('./routes/payments'));
// Cho phép trình duyệt truy cập các file trong thư mục uploads và public
app.use('/uploads', express.static('uploads'));
app.use(express.static('public'));
mongoose.connect(
  process.env.MONGODB_URI || 'mongodb://localhost:27017/cua-hang-do-uong'
);
mongoose.connection.on('connected', function () {
  console.log("connected");
})
mongoose.connection.on('disconnected', function () {
  console.log("disconnected");
})

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  next(createError(404));
});

// error handler
app.use(function (err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.status(err.status || 500).json({
    message: err.message,
    error: req.app.get('env') === 'development' ? err : {}
});
});

module.exports = app;
