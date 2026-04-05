var express = require('express');
var router = express.Router();
let path = require('path');

/* GET home page (Root API endpoint). */
router.get('/', function(req, res, next) {
  // Thay vì render giao diện HTML (MVC), RESTful API trả về dữ liệu chuẩn JSON
  res.status(200).json({
    success: true,
    message: "Welcome to Cua Hang Do Uong API",
    version: "1.0.0",
    description: "Backend REST API: CRUD, Authentication, Authorization, Uploads"
  });
});

/* GET chat test client. */
// Việc dùng res.sendFile ở đây là an toàn. Nó chỉ phục vụ một file tĩnh (HTML thuần) 
// để bạn test chức năng Socket.io, hoàn toàn không dính dáng đến Template Engine (EJS) hay MVC.
router.get('/chat', function(req, res, next) {
  res.sendFile(path.join(__dirname, '../resources/chat.html'));
});

module.exports = router;