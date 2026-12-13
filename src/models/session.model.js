import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: [true, "user is requered"]
    },
    refreshTokenHash: {
        type: String,
        required: [true, "refreshToken is requered"]
    },
    ip:{
        type: String,
        required: [true, "IP is requered"]
    },
    userAgent: {
        type: String,
        required: [true, "user Agent is requered"]
    },
    revoked: {
        type: Boolean,
        default: false
    }
},{
    timestamps: true
})


const sessionModel = mongoose.model('sessions', sessionSchema)

export default sessionModel