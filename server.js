require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;

// ==================================================
// MIDDLEWARE
// ==================================================

app.use(express.json());

// ==================================================
// MONGODB CONNECTION
// ==================================================

mongoose
    .connect(process.env.MONGODB_URI)
    .then(() => {
        console.log("MongoDB connected successfully!");
    })
    .catch((error) => {
        console.error(
            "MongoDB connection failed:",
            error.message
        );
    });

// ==================================================
// USER SCHEMA
// ==================================================

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        password: {
            type: String,
            required: true
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model("User", userSchema);

// ==================================================
// ORDER SCHEMA
// ==================================================

const orderSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        items: [
            {
                productId: {
                    type: Number,
                    required: true
                },

                quantity: {
                    type: Number,
                    required: true,
                    min: 1
                }
            }
        ],

        shippingAddress: {
            fullName: {
                type: String,
                required: true
            },

            address: {
                type: String,
                required: true
            },

            city: {
                type: String,
                required: true
            },

            pincode: {
                type: String,
                required: true
            },

            phone: {
                type: String,
                required: true
            }
        },

        totalAmount: {
            type: Number,
            required: true
        },

        status: {
            type: String,
            default: "Processing"
        }
    },
    {
        timestamps: true
    }
);

const Order = mongoose.model("Order", orderSchema);

// ==================================================
// PRODUCTS
// ==================================================

const products = [
    {
        id: 1,
        name: "Classic T-Shirt",
        price: 599,
        image: "https://placehold.co/500x500?text=T-Shirt"
    },

    {
        id: 2,
        name: "Casual Shoes",
        price: 1499,
        image: "https://placehold.co/500x500?text=Shoes"
    },

    {
        id: 3,
        name: "Leather Wallet",
        price: 799,
        image: "https://placehold.co/500x500?text=Wallet"
    },

    {
        id: 4,
        name: "Stylish Watch",
        price: 1999,
        image: "https://placehold.co/500x500?text=Watch"
    }
];

// ==================================================
// JWT
// ==================================================

const JWT_SECRET =
    process.env.JWT_SECRET || "fallback_secret";

// ==================================================
// AUTHENTICATION MIDDLEWARE
// ==================================================

function authenticateToken(req, res, next) {

    const authHeader =
        req.headers.authorization;

    const token =
        authHeader &&
        authHeader.startsWith("Bearer ")
            ? authHeader.split(" ")[1]
            : null;

    if (!token) {
        return res.status(401).json({
            message: "Authentication required"
        });
    }

    try {

        const decoded = jwt.verify(
            token,
            JWT_SECRET
        );

        req.user = decoded;

        next();

    } catch (error) {

        return res.status(403).json({
            message: "Invalid or expired token"
        });
    }
}

// ==================================================
// REGISTER
// ==================================================

app.post("/api/register", async (req, res) => {

    try {

        const {
            name,
            email,
            password
        } = req.body;

        if (!name || !email || !password) {

            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 6) {

            return res.status(400).json({
                message:
                    "Password must be at least 6 characters"
            });
        }

        const existingUser =
            await User.findOne({
                email: email.toLowerCase().trim()
            });

        if (existingUser) {

            return res.status(400).json({
                message: "User already exists"
            });
        }

        const hashedPassword =
            await bcrypt.hash(password, 10);

        const user = new User({

            name: name.trim(),

            email:
                email.toLowerCase().trim(),

            password:
                hashedPassword
        });

        await user.save();

        res.status(201).json({
            message: "Registration successful"
        });

    } catch (error) {

        console.error(
            "Registration error:",
            error
        );

        res.status(500).json({
            message: "Registration failed"
        });
    }
});

// ==================================================
// LOGIN
// ==================================================

app.post("/api/login", async (req, res) => {

    try {

        const {
            email,
            password
        } = req.body;

        if (!email || !password) {

            return res.status(400).json({
                message:
                    "Email and password are required"
            });
        }

        const user =
            await User.findOne({
                email:
                    email.toLowerCase().trim()
            });

        if (!user) {

            return res.status(401).json({
                message:
                    "Invalid email or password"
            });
        }

        const passwordMatch =
            await bcrypt.compare(
                password,
                user.password
            );

        if (!passwordMatch) {

            return res.status(401).json({
                message:
                    "Invalid email or password"
            });
        }

        const token =
            jwt.sign(
                {
                    id: user._id,
                    name: user.name,
                    email: user.email
                },

                JWT_SECRET,

                {
                    expiresIn: "1h"
                }
            );

        res.json({

            message: "Login successful",

            token,

            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {

        console.error(
            "Login error:",
            error
        );

        res.status(500).json({
            message: "Login failed"
        });
    }
});

// ==================================================
// GET PRODUCTS
// ==================================================

app.get("/api/products", (req, res) => {

    res.json(products);

});

// ==================================================
// GET SINGLE PRODUCT
// ==================================================

app.get("/api/products/:id", (req, res) => {

    const id =
        Number(req.params.id);

    const product =
        products.find(
            product =>
                product.id === id
        );

    if (!product) {

        return res.status(404).json({
            message: "Product not found"
        });
    }

    res.json(product);

});

// ==================================================
// CREATE ORDER
// ==================================================

app.post(
    "/api/orders",
    authenticateToken,
    async (req, res) => {

        try {

            const {
                items,
                shippingAddress
            } = req.body;

            // ------------------------------
            // Validate cart
            // ------------------------------

            if (
                !items ||
                !Array.isArray(items) ||
                items.length === 0
            ) {

                return res.status(400).json({
                    message: "Cart is empty"
                });
            }

            // ------------------------------
            // Validate shipping address
            // ------------------------------

            if (
                !shippingAddress ||
                !shippingAddress.fullName ||
                !shippingAddress.address ||
                !shippingAddress.city ||
                !shippingAddress.pincode ||
                !shippingAddress.phone
            ) {

                return res.status(400).json({
                    message:
                        "Complete shipping information is required"
                });
            }

            // ------------------------------
            // Calculate total
            // ------------------------------

            let totalAmount = 0;

            const orderItems = [];

            for (const item of items) {

                const product =
                    products.find(
                        product =>
                            product.id ===
                            Number(item.id)
                    );

                if (!product) {

                    return res.status(400).json({
                        message:
                            `Product ${item.id} not found`
                    });
                }

                const quantity =
                    Number(item.quantity);

                if (
                    !Number.isInteger(quantity) ||
                    quantity < 1
                ) {

                    return res.status(400).json({
                        message:
                            "Invalid product quantity"
                    });
                }

                totalAmount +=
                    product.price * quantity;

                orderItems.push({
                    productId: product.id,
                    quantity: quantity
                });
            }

            // ------------------------------
            // Create order
            // ------------------------------

            const order =
                new Order({

                    userId:
                        req.user.id,

                    items:
                        orderItems,

                    shippingAddress:
                        shippingAddress,

                    totalAmount:
                        totalAmount,

                    status:
                        "Processing"
                });

            await order.save();

            console.log(
                "Order created:",
                order._id
            );

            // ------------------------------
            // Response
            // ------------------------------

            res.status(201).json({

                message:
                    "Order placed successfully!",

                orderId:
                    order._id,

                totalAmount:
                    totalAmount
            });

        } catch (error) {

            console.error(
                "Order error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to place order"
            });
        }
    }
);

// ==================================================
// GET MY ORDERS
// ==================================================

app.get(
    "/api/orders",
    authenticateToken,
    async (req, res) => {

        try {

            const orders =
                await Order.find({
                    userId: req.user.id
                })
                .sort({
                    createdAt: -1
                });

            res.json(orders);

        } catch (error) {

            console.error(
                "Get orders error:",
                error
            );

            res.status(500).json({
                message:
                    "Failed to load orders"
            });
        }
    }
);

// ==================================================
// API STATUS
// ==================================================

app.get("/api", (req, res) => {

    res.json({
        message:
            "ShopEase E-Commerce Store API is running!"
    });

});

// ==================================================
// SERVE FRONTEND
// ==================================================

app.use(
    express.static(
        path.join(
            __dirname,
            "frontend"
        )
    )
);

// ==================================================
// START SERVER
// ==================================================

app.listen(
    PORT,
    () => {

        console.log(
            `Server running at http://localhost:${PORT}`
        );

    }
);