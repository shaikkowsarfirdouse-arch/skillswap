import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import config from "../config.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import {
  sendVerificationEmail,
  sendResetPasswordEmail,
} from "../mailService.js";


// ================= REGISTER =================
export const registerService = async ({
  username,
  email,
  password,
  skills,
  offeredSkills,
  desiredSkills,
  skillContext,
  learningGoals,
  skillLevel,
  bio,
}) => {
  const normalizedEmail = email?.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });

  // Case 1: already verified
  if (existingUser && existingUser.isVerified) {
    throw new AppError("Email already registered", 409);
  }

  // Case 2: exists but not verified → resend
  if (existingUser && !existingUser.isVerified) {
    const token = crypto.randomBytes(32).toString("hex");

    existingUser.verificationToken = token;
    existingUser.verificationTokenExpires = Date.now() + 3600000;

    await existingUser.save();
    try {
      const mailResult = await sendVerificationEmail(normalizedEmail, token);
      if (mailResult?.simulated && config.environment !== 'production') {
        return {
          message: "Verification link generated (dev mode).",
          verificationLink: mailResult.link,
        };
      }
    } catch (mailError) {
      console.error("Failed to resend verification email:", mailError?.message || mailError);
      return { message: "Verification email could not be sent. Please try again shortly." };
    }

    return { message: "Verification email resent." };
  }

  // New user
  const hashedPassword = await bcrypt.hash(password, 10);

  const verificationToken = crypto.randomBytes(32).toString("hex");

  const user = new User({
    username: username?.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    skills,
    offeredSkills: offeredSkills || [],
    desiredSkills: desiredSkills || [],
    skillContext: skillContext || '',
    learningGoals: learningGoals || [],
    skillLevel: skillLevel || 'Intermediate',
    bio,
    isVerified: false,
    verificationToken,
    verificationTokenExpires: Date.now() + 3600000,
  });

  await user.save();
  try {
    const mailResult = await sendVerificationEmail(normalizedEmail, verificationToken);
    if (mailResult?.simulated && config.environment !== 'production') {
      return {
        message: "Account created! Verify your email using the link below (dev mode).",
        verificationLink: mailResult.link,
      };
    }
  } catch (mailError) {
    console.error("Failed to send verification email:", mailError?.message || mailError);
    return {
      message: "User registered. Please check your email shortly to verify your account.",
    };
  }

  return {
    message: "User registered. Please verify your email.",
  };
};


// ================= VERIFY EMAIL =================
export const verifyEmailService = async (token) => {
  const user = await User.findOne({
    verificationToken: token,
    verificationTokenExpires: { $gt: Date.now() },
  });

  if (!user) {
    throw new AppError("Invalid or expired token", 400);
  }

  if (user.isVerified) {
    return { message: "Already verified" };
  }

  user.isVerified = true;
  user.verificationToken = undefined;
  user.verificationTokenExpires = undefined;

  await user.save();

  return { success: true };
};


// ================= RESEND VERIFICATION =================
export const resendVerificationService = async (email) => {
  if (!email) {
    throw new AppError("Email is required", 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new AppError("No account found with this email address", 404);
  }

  if (user.isVerified) {
    return { message: "Account is already verified. Please sign in." };
  }

  const token = crypto.randomBytes(32).toString("hex");
  user.verificationToken = token;
  user.verificationTokenExpires = Date.now() + 3600000;

  await user.save();

  try {
    const mailResult = await sendVerificationEmail(normalizedEmail, token);
    if (mailResult?.simulated && config.environment !== 'production') {
      return {
        message: "Verification link generated (dev mode).",
        verificationLink: mailResult.link,
      };
    }
  } catch (mailError) {
    console.error("Failed to resend verification email:", mailError?.message || mailError);
    throw new AppError("Failed to send verification email. Please verify your email configuration.", 500);
  }

  return { message: "Verification email sent successfully. Please check your inbox." };
};


// ================= LOGIN =================
export const loginService = async ({ email, password }) => {
  const normalizedEmail = email?.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new AppError("Invalid credentials", 401);
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    throw new AppError("Invalid credentials", 401);
  }

  if (!user.isVerified) {
    throw new AppError("Please verify your email first", 403);
  }

  const token = jwt.sign(
    { userId: user._id },
    config.jwtSecret,
    { expiresIn: "24h" }
  );

  return {
    token,
    user: {
      _id: user._id,
      username: user.username,
      email: user.email,
      skills: user.skills,
      offeredSkills: user.offeredSkills,
      desiredSkills: user.desiredSkills,
      skillContext: user.skillContext,
      learningGoals: user.learningGoals,
      skillLevel: user.skillLevel,
      bio: user.bio,
      avatar: user.avatar,
      coverPhoto: user.coverPhoto,
      city: user.city,
      location: user.location,
      availability: user.availability,
      portfolioLinks: user.portfolioLinks,
      reputationScore: user.reputationScore,
      badges: user.badges,
      role: user.role,
      verificationBadge: user.verificationBadge,
      verified: user.isVerified,
    },
  };
};


// ================= UPDATE PROFILE =================
export const updateProfileService = async (userId, data) => {
  const user = await User.findByIdAndUpdate(userId, data, { new: true });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return {
    user: {
      _id: user._id,
      username: user.username,
      email: user.email,
      bio: user.bio,
      skills: user.skills,
      offeredSkills: user.offeredSkills,
      desiredSkills: user.desiredSkills,
      skillContext: user.skillContext,
      learningGoals: user.learningGoals,
      skillLevel: user.skillLevel,
      verified: user.isVerified,
    },
  };
};


// ================= FORGOT PASSWORD =================
export const forgotPasswordService = async (email) => {
  const normalizedEmail = email?.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new AppError("No user with that email", 404);
  }

  const token = crypto.randomBytes(32).toString("hex");

  user.resetPasswordToken = token;
  user.resetPasswordExpires = Date.now() + 3600000;

  await user.save();
  const mailResult = await sendResetPasswordEmail(normalizedEmail, token);

  return {
    message: "Password reset email sent.",
    ...(mailResult?.simulated && config.environment !== 'production' ? { resetLink: mailResult.link } : {}),
  };
};


// ================= RESET PASSWORD =================
export const resetPasswordService = async (token, newPassword) => {
  const user = await User.findOne({
    resetPasswordToken: token,
    resetPasswordExpires: { $gt: Date.now() },
  });

  if (!user) {
    throw new AppError("Invalid or expired token", 400);
  }

  user.password = await bcrypt.hash(newPassword, 10);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;

  await user.save();

  return { message: "Password reset successful" };
};