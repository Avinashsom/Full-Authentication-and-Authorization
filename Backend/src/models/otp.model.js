import mongoose from "mongoose";

const otpSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, "Email is required"],
    },
    otpHash: {
        type: String,
        required: [true, "OTP is required"],
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, "User is required"],
    }
}, { timestamps: true });

const OtpModel = mongoose.model("otps", otpSchema);

export default OtpModel;