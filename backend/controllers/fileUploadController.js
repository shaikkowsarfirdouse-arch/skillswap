import cloudinary from "../utils/cloudinary.js";
import User from "../models/User.js";

const hasCloudinaryConfig = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

const uploadImageOrInline = async (file, folder) => {
  if (!hasCloudinaryConfig()) {
    const base64 = file.buffer.toString("base64");
    return `data:${file.mimetype};base64,${base64}`;
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, res) => {
        if (error) reject(error);
        else resolve(res);
      }
    );
    stream.end(file.buffer);
  });
  return result.secure_url;
};

export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file received" });

    const imageUrl = await uploadImageOrInline(req.file, "skillswap/avatars");

    const user = await User.findByIdAndUpdate(
      req.userId,
      { avatar: imageUrl },
      { new: true }
    ).select("-password");

    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export const uploadCoverPhoto = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file received" });

    const imageUrl = await uploadImageOrInline(req.file, "skillswap/covers");

    const user = await User.findByIdAndUpdate(
      req.userId,
      { coverPhoto: imageUrl },
      { new: true }
    ).select("-password");

    res.json({ user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
