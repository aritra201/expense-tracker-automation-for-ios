const express = require('express');
const authController = require('../controllers/auth.controller');
const authDto = require('../model/dto/auth.dto');
const { validateRequest } = require('../middlewares/requestValidator');
const { authMiddleware } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/login', authDto.loginValidation, validateRequest, authController.login);
router.post('/google', authDto.googleAuthValidation, validateRequest, authController.googleAuth);
router.post('/register', authDto.registerValidation, validateRequest, authController.register);
router.post('/verify-registration-otp', authDto.verifyRegistrationOtpValidation, validateRequest, authController.verifyRegistrationOtp);
router.post('/resend-registration-otp', authDto.resendRegistrationOtpValidation, validateRequest, authController.resendRegistrationOtp);
router.post('/change-password', authMiddleware, authDto.changePasswordValidation, validateRequest, authController.changePassword);
router.post('/forgot-password', authDto.forgotPasswordValidation, validateRequest, authController.forgotPassword);
router.post('/verify-forgot-password-otp', authDto.verifyForgotPasswordOtpValidation, validateRequest, authController.verifyForgotPasswordOtp);
router.post('/resend-forgot-password-otp', authDto.resendForgotPasswordOtpValidation, validateRequest, authController.resendForgotPasswordOtp);
router.post('/reset-password', authDto.resetPasswordValidation, validateRequest, authController.resetPassword);
router.post('/refresh-token', authDto.refreshTokenValidation, validateRequest, authController.refreshToken);
router.post('/logout', authDto.logoutValidation, validateRequest, authController.logout);

module.exports = router;