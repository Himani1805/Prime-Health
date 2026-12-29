const cloudinary = require('cloudinary').v2;
const multer = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!/^image\/(jpg|jpeg|png)$/.test(file.mimetype)) {
      return cb(Object.assign(new Error('Only JPG or PNG images are allowed'), { statusCode: 400 }));
    }
    cb(null, true);
  },
});

const uploadToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    if (!process.env.CLOUDINARY_CLOUD_NAME) {
      return reject(Object.assign(new Error('Image uploads are not configured'), { statusCode: 503 }));
    }
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'hms-users',
        transformation: [{ width: 500, height: 500, crop: 'limit' }],
        timeout: 15000,
      },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(file.buffer);
  });

/** Uploads an optional image; a failed upload never blocks saving the record. */
const uploadOptionalImage = async (file) => {
  if (!file) return '';
  try {
    return (await uploadToCloudinary(file)).secure_url;
  } catch (error) {
    console.error('Image upload failed:', error.message);
    return '';
  }
};

module.exports = { upload, uploadToCloudinary, uploadOptionalImage };
