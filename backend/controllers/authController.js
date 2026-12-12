import {
  registerService,
  loginService,
  updateProfileService,
  verifyEmailService,
  resendVerificationService,
  forgotPasswordService,
  resetPasswordService,
} from "../services/authService.js";


// ================= REGISTER =================
export const register = async (req, res, next) => {
  try {
    const result = await registerService(req.body);

    const io = req.app.get("io");
    if (io && result.user) {
      io.emit("userRegistered", result.user);
    }

    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};


// ================= LOGIN =================
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new Error("Email and password are required");
    }

    const result = await loginService({ email, password });

    res.cookie("token", result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "None",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};


// ================= UPDATE PROFILE =================
export const updateProfile = async (req, res, next) => {
  try {
    const result = await updateProfileService(req.userId, req.body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};


// ================= VERIFY EMAIL =================
export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.body;

    const result = await verifyEmailService(token);

    res.status(200).json({
      message: result.message || "Email verified successfully",
    });
  } catch (err) {
    next(err);
  }
};


// ================= FORGOT PASSWORD =================
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const result = await forgotPasswordService(email);

    res.status(200).json({
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
};


// ================= RESET PASSWORD =================
export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    const result = await resetPasswordService(token, password);

    res.status(200).json({
      message: result.message,
    });
  } catch (err) {
    next(err);
  }
};


// ================= RESEND VERIFICATION =================
export const resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    const result = await resendVerificationService(email);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};