// =====================================================
// SHOP EASE - CHECKOUT
// =====================================================


// =====================================================
// GET CART
// =====================================================

let cart =
    JSON.parse(localStorage.getItem("cart")) || [];


// =====================================================
// GET HTML ELEMENTS
// =====================================================

const checkoutItems =
    document.getElementById("checkout-items");

const checkoutTotal =
    document.getElementById("checkout-total");

const checkoutForm =
    document.getElementById("checkoutForm");

const checkoutMessage =
    document.getElementById("checkout-message");

const orderSuccess =
    document.getElementById("order-success");

const successName =
    document.getElementById("success-name");

const successOrderId =
    document.getElementById("success-order-id");

const successTotal =
    document.getElementById("success-total");


// =====================================================
// LOAD CART
// =====================================================

async function loadCheckoutCart() {

    try {

        // Check cart

        if (!cart || cart.length === 0) {

            checkoutItems.innerHTML = `
                <p>Your cart is empty.</p>

                <a href="index.html">
                    Continue Shopping
                </a>
            `;

            checkoutTotal.textContent = "0";

            return;
        }


        // Get products

        const response =
            await fetch("/api/products");


        if (!response.ok) {

            throw new Error(
                "Unable to load products"
            );

        }


        const products =
            await response.json();


        checkoutItems.innerHTML = "";

        let total = 0;


        // =================================================
        // DISPLAY CART PRODUCTS
        // =================================================

        cart.forEach((cartItem) => {

            const product =
                products.find(
                    item =>
                        Number(item.id) ===
                        Number(cartItem.id)
                );


            if (!product) {
                return;
            }


            const quantity =
                Number(cartItem.quantity);


            const itemTotal =
                Number(product.price) *
                quantity;


            total += itemTotal;


            const item =
                document.createElement("div");


            item.className =
                "checkout-item";


            item.innerHTML = `
                
                <div>

                    <h4>
                        ${product.name}
                    </h4>

                    <p>
                        ₹${product.price}
                        ×
                        ${quantity}
                    </p>

                </div>

                <strong>
                    ₹${itemTotal}
                </strong>

            `;


            checkoutItems.appendChild(item);

        });


        checkoutTotal.textContent =
            total.toFixed(0);


    } catch (error) {

        console.error(
            "Checkout cart error:",
            error
        );


        checkoutItems.innerHTML = `
            <p>
                Unable to load cart.
            </p>
        `;

    }

}


// =====================================================
// GET INPUT VALUE
// =====================================================

function getValue(id) {

    const element =
        document.getElementById(id);


    if (!element) {

        console.error(
            `Element #${id} not found`
        );

        return "";

    }


    return element.value.trim();

}


// =====================================================
// PLACE ORDER
// =====================================================

checkoutForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();


        // Clear previous message

        checkoutMessage.textContent = "";


        // =================================================
        // CHECK CART
        // =================================================

        if (!cart || cart.length === 0) {

            checkoutMessage.textContent =
                "Your cart is empty.";

            checkoutMessage.style.color =
                "red";

            return;
        }


        // =================================================
        // GET SHIPPING INFORMATION
        // =================================================

        const fullName =
            getValue("fullName");

        const address =
            getValue("address");

        const city =
            getValue("city");

        const pincode =
            getValue("pincode");

        const phone =
            getValue("phone");


        // =================================================
        // VALIDATE SHIPPING INFORMATION
        // =================================================

        if (
            !fullName ||
            !address ||
            !city ||
            !pincode ||
            !phone
        ) {

            checkoutMessage.textContent =
                "Complete shipping information is required";

            checkoutMessage.style.color =
                "red";

            return;
        }


        // =================================================
        // PINCODE VALIDATION
        // =================================================

        if (!/^[0-9]{6}$/.test(pincode)) {

            checkoutMessage.textContent =
                "Please enter a valid 6-digit PIN code.";

            checkoutMessage.style.color =
                "red";

            return;
        }


        // =================================================
        // PHONE VALIDATION
        // =================================================

        if (!/^[0-9]{10}$/.test(phone)) {

            checkoutMessage.textContent =
                "Please enter a valid 10-digit phone number.";

            checkoutMessage.style.color =
                "red";

            return;
        }


        // =================================================
        // GET LOGIN TOKEN
        // =================================================

        const token =
            localStorage.getItem("token");


        if (!token) {

            checkoutMessage.textContent =
                "Please login before placing your order.";

            checkoutMessage.style.color =
                "red";


            setTimeout(() => {

                window.location.href =
                    "login.html";

            }, 1000);


            return;
        }


        // =================================================
        // CALCULATE TOTAL
        // =================================================

        let total = 0;


        try {

            const response =
                await fetch("/api/products");


            if (!response.ok) {

                throw new Error(
                    "Unable to load products"
                );

            }


            const products =
                await response.json();


            cart.forEach((cartItem) => {

                const product =
                    products.find(
                        item =>
                            Number(item.id) ===
                            Number(cartItem.id)
                    );


                if (product) {

                    total +=
                        Number(product.price) *
                        Number(cartItem.quantity);

                }

            });


        } catch (error) {

            console.error(
                "Total calculation error:",
                error
            );


            checkoutMessage.textContent =
                "Unable to calculate order total.";

            checkoutMessage.style.color =
                "red";

            return;
        }


        // =================================================
        // CREATE ORDER DATA
        // =================================================
        //
        // IMPORTANT:
        // Backend expects "shippingAddress"
        // NOT "customer"
        //
        // =================================================

        const orderData = {

            items: cart,

            shippingAddress: {

                fullName:
                    fullName,

                address:
                    address,

                city:
                    city,

                pincode:
                    pincode,

                phone:
                    phone

            },

            totalAmount:
                total

        };


        console.log(
            "Sending order:",
            orderData
        );


        // =================================================
        // DISABLE BUTTON
        // =================================================

        const submitButton =
            checkoutForm.querySelector(
                'button[type="submit"]'
            );


        submitButton.disabled =
            true;


        submitButton.textContent =
            "Placing Order...";


        // =================================================
        // SEND ORDER TO SERVER
        // =================================================

        try {

            const orderResponse =
                await fetch(
                    "/api/orders",
                    {

                        method: "POST",

                        headers: {

                            "Content-Type":
                                "application/json",

                            "Authorization":
                                `Bearer ${token}`

                        },

                        body:
                            JSON.stringify(orderData)

                    }
                );


            const data =
                await orderResponse.json();


            console.log(
                "Server response:",
                data
            );


            // =================================================
            // SERVER ERROR
            // =================================================

            if (!orderResponse.ok) {

                throw new Error(
                    data.message ||
                    "Unable to place order"
                );

            }


            // =================================================
            // SUCCESS
            // =================================================

            checkoutForm.style.display =
                "none";


            checkoutMessage.style.display =
                "none";


            orderSuccess.style.display =
                "block";


            successName.textContent =
                fullName;


            successOrderId.textContent =
                data.orderId ||
                data._id ||
                "N/A";


            successTotal.textContent =
                data.totalAmount ||
                total;


            // =================================================
            // CLEAR CART
            // =================================================

            localStorage.removeItem(
                "cart"
            );


            cart = [];


        } catch (error) {

            console.error(
                "Order error:",
                error
            );


            checkoutMessage.textContent =
                error.message ||
                "Unable to connect to server.";


            checkoutMessage.style.color =
                "red";


            submitButton.disabled =
                false;


            submitButton.textContent =
                "Place Order";

        }

    }
);


// =====================================================
// START
// =====================================================

loadCheckoutCart();