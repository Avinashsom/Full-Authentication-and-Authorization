import userModel from '../models/user.model.js';
import crypto from "crypto";
import jwt from 'jsonwebtoken';
import config from "../config/config.js"
import sessionModel from '../models/session.model.js';
import { sendEmail } from '../services/email.service.js';
import { generateOtp, getOtpHtml } from '../utils/util.js';
import otpModel from '../models/otp.model.js';



export async function register(req,res) {
    const {username,email,password} = req.body;

    const isAlreadyRegister = await userModel.findOne({
        $or: [
            {username},
            {email}
        ]
    })

    if(isAlreadyRegister){
        return res.status(409).json({
            message: "Username or email already exits"
        })
    }

    const hashPassword = crypto.createHash("sha256").update(password).digest("hex");

    const user = await userModel.create({
        username,
        email,
        password: hashPassword
    })

    const otp = generateOtp();
    const html = getOtpHtml(otp);

    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    await otpModel.create({
        email,
        otpHash,
        user: user._id
    })

    await sendEmail(email, "Verify your email", `Your OTP is ${otp}`, html);

    return res.status(201).json({
        message: "user register seccusfully",
        user : {
            username: user.username,
            email: user.email,
            verified: user.verified
        }
    })

}


export async function login(req,res) {

    const {email,password} = req.body;

    const user = await userModel.findOne({email})

    if(!user) {
        return res
            .status(400)
            .json({message: "Email is wrong, user not found"})
    }

    if(!user.verified) {
        return res
            .status(400)
            .json({message: "Email is not verified, please verify your email"})
    }

    const hashedPassword = crypto.createHash('sha256').update(password).digest('hex')

    const isPasswordValid = hashedPassword === user.password

    if(!isPasswordValid) {
        return res
            .status(400)
            .json({
                message: "Invalid email or password"
            })
    }

    const refreshToken = jwt.sign(
        {
            id: user._id
        },
        config.JWT_SECRET,
        {
            expiresIn: "7d"
        }
    )

    const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex')

    const session = await sessionModel.create({
        user: user._id,
        refreshTokenHash,
        ip: req.ip,
        userAgent: req.headers[ "user-agent" ]
    })

    const accessToken = jwt.sign(
        {
            id: user._id,
            sessionId: session._id
        },
        config.JWT_SECRET,
        {
            expiresIn: "15m"
        }
    )

    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000    // 7 days
    })

    return res.status(201).json({
        message: "user login seccusfully",
        user : {
            username: user.username,
            email: user.email
        },
        accessToken
    })

}


export async function getMe(req,res) {
    const token = req.headers.authorization?.split(" ")[ 1 ];

    if(!token) {
        return res
            .status(404)
            .json({message: "Token not Found"})
    }

    const decoded = jwt.verify(token, config.JWT_SECRET);

    const user = await userModel.findById(decoded.id)

    return res.status(200).json({
        message: "User fetch successfully",
        user: {
            username: user.username,
            email: user.email
        }
    })
}


export async function refreshToken(req,res) {
    const refreshToken = req.cookies.refreshToken

    if(!refreshToken) {
        return res
            .status(404)
            .json({message: "refresh token not found"})
    }

    const decoded = jwt.verify(refreshToken, config.JWT_SECRET);

    const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    const session = await sessionModel.findOne({
        refreshTokenHash,
        revoked: false
    })

    if(!session) {
        return res
            .status(400)
            .json({ message: "Invalid refresh token, session not found"});
    }

    const accessToken = jwt.sign(
        {
            id: decoded.id
        },
        config.JWT_SECRET,
        {
            expiresIn: "15m"
        }
    )

    const newRefreshToken = jwt.sign(
        {
            id: user._id
        },
        config.JWT_SECRET,
        {
            expiresIn: "7d"
        }
    )

    const newRefreshTokenHash = crypto.createHash('sha256').update(newRefreshToken).digest('hex')

    session.refreshTokenHash = newRefreshTokenHash
    await session.save();

    res.cookie("refreshToken", newRefreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000    // 7 days
    })

    return res
        .status(200)
        .json({
            message: "accessToken is created successfully",
            accessToken
        })
}


export async function logout(req,res) {
    const refreshToken = req.cookies.refreshToken

    if(!refreshToken) {
        return res
            .status(400)
            .json({
                message: "refresh token is not found"
            })
    }

    const refreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    const session = await sessionModel.findOne({
        refreshTokenHash,
        revoked: false
    })

    if(!session) {
        return res
            .status(400)
            .json({ message: "Invalid refresh token, session not found"});
    }

    session.revoked = true;

    await session.save();

    res.clearCookie("refreshToken")

    return res
        .status(200)
        .json({
            message: "User Logout Successfully"
        })

}


export async function logoutAll(req,res) {
    const refreshToken = req.cookies.refreshToken

    if(!refreshToken) {
        return res
            .status(400)
            .json({
                message: "refresh token is not found"
            })
    }

    const decoded = jwt.verify(refreshToken, config.JWT_SECRET)

    await sessionModel.updateMany({
        user: decoded.id,
        revoked: false
    }, {
        revoked: true
    })

    res.clearCookie("refreshToken")

    return res
        .status(200)
        .json({
            message: "User Logout from All devices Successfully"
        })
}

export async function verifyEmail(req,res) {
    const {email, otp} = req.body;

    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    const otpRecord = await otpModel.findOne({
        email,
        otpHash
    })

    if(!otpRecord) {
        return res
            .status(400)
            .json({message: "Invalid OTP"})
    }

    const user = await userModel.findByIdAndUpdate(
       otpRecord.user,
       { verified: true }
    );

    await otpModel.deleteMany({ user: otpRecord.user });

    return res
        .status(200)
        .json({
            message: "Email verified successfully",
            user: {
                username: user.username,
                email: user.email,
                verified: user.verified
            }
        })
}