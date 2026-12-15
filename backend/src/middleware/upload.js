const multer = require('multer');

const fileFilter = (req, file, cb) => {
  if (/^image\/(jpeg|png|webp)$/.test(file.mimetype)) return cb(null, true);
  const err = new Error('Only JPG, PNG or WEBP images are allowed');
  err.status = 400;
  cb(err);
};

// Photos are kept in memory (no disk, no volume).
module.exports = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
});
