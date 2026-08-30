let cart = JSON.parse(localStorage.getItem("cart")) || [];

const productContainer = document.getElementById("product-container");
const cartContainer = document.getElementById("cart-container");
const cartCount = document.getElementById("cart-count");
const cartTotal = document.getElementById("cart-total");
const checkoutBtn = document.getElementById("checkout-btn");


// ===============================
// LOAD PRODUCTS
// ===============================

async function loadProducts() {

    try {

        const response = await fetch("/api/products");

        if (!response.ok) {
            throw new Error("Failed to load products");
        }

        const products = await response.json();

        productContainer.innerHTML = "";

        products.forEach((product) => {

            const productCard = document.createElement("div");

            productCard.className = "product-card";

            productCard.innerHTML = `
                <img 
                    src="${product.image}" 
                    alt="${product.name}"
                >

                <h3>${product.name}</h3>

                <p>₹${product.price}</p>

                <button 
                    class="add-cart"
                    onclick="addToCart(${product.id})"
                >
                    Add to Cart
                </button>
            `;

            productContainer.appendChild(productCard);

        });

    } catch (error) {

        console.error("Error loading products:", error);

        productContainer.innerHTML =
            "<p>Unable to load products.</p>";
    }
}


// ===============================
// ADD TO CART
// ===============================

function addToCart(productId) {

    const existingProduct = cart.find(
        item => item.id === productId
    );

    if (existingProduct) {

        existingProduct.quantity++;

    } else {

        cart.push({
            id: productId,
            quantity: 1
        });
    }

    saveCart();

    alert("Product added to cart!");
}


// ===============================
// SAVE CART
// ===============================

function saveCart() {

    localStorage.setItem(
        "cart",
        JSON.stringify(cart)
    );

    updateCart();
}


// ===============================
// UPDATE CART
// ===============================

async function updateCart() {

    try {

        const response = await fetch("/api/products");

        if (!response.ok) {
            throw new Error("Failed to load products");
        }

        const products = await response.json();

        cartContainer.innerHTML = "";

        let total = 0;
        let totalItems = 0;

        // Empty cart
        if (cart.length === 0) {

            cartContainer.innerHTML =
                "<p>Your cart is empty.</p>";

            cartCount.textContent = "0";
            cartTotal.textContent = "0";

            return;
        }


        // Display cart items
        cart.forEach((cartItem) => {

            const product = products.find(
                item => item.id === cartItem.id
            );

            if (!product) return;

            const itemTotal =
                product.price * cartItem.quantity;

            total += itemTotal;

            totalItems += cartItem.quantity;


            const cartItemElement =
                document.createElement("div");

            cartItemElement.className =
                "cart-item";


            cartItemElement.innerHTML = `

                <div class="cart-product">

                    <img 
                        src="${product.image}"
                        alt="${product.name}"
                        width="70"
                    >

                    <div>
                        <h3>${product.name}</h3>

                        <p>
                            ₹${product.price}
                        </p>
                    </div>

                </div>


                <div class="quantity-controls">

                    <button
                        onclick="changeQuantity(
                            ${product.id},
                            -1
                        )"
                    >
                        −
                    </button>

                    <span>
                        ${cartItem.quantity}
                    </span>

                    <button
                        onclick="changeQuantity(
                            ${product.id},
                            1
                        )"
                    >
                        +
                    </button>

                </div>


                <strong>
                    ₹${itemTotal}
                </strong>


                <button
                    class="remove-btn"
                    onclick="removeFromCart(
                        ${product.id}
                    )"
                >
                    Remove
                </button>
            `;

            cartContainer.appendChild(
                cartItemElement
            );

        });


        // Update cart information
        cartCount.textContent = totalItems;

        cartTotal.textContent = total;

    } catch (error) {

        console.error(
            "Error updating cart:",
            error
        );
    }
}


// ===============================
// CHANGE QUANTITY
// ===============================

function changeQuantity(productId, change) {

    const item = cart.find(
        item => item.id === productId
    );

    if (!item) return;

    item.quantity += change;


    // Remove when quantity reaches 0
    if (item.quantity <= 0) {

        cart = cart.filter(
            item => item.id !== productId
        );
    }

    saveCart();
}


// ===============================
// REMOVE PRODUCT
// ===============================

function removeFromCart(productId) {

    cart = cart.filter(
        item => item.id !== productId
    );

    saveCart();

    alert("Product removed from cart.");
}


// =====================================================
// CHECKOUT
// =====================================================

if (checkoutBtn) {

    checkoutBtn.addEventListener(
        "click",
        function () {

            // Check cart

            if (!cart || cart.length === 0) {

                alert(
                    "Your cart is empty!"
                );

                return;
            }


            // Check login

            const token =
                localStorage.getItem("token");


            if (!token) {

                alert(
                    "Please login before checkout."
                );

                window.location.href =
                    "login.html";

                return;
            }


            // Open checkout

            window.location.href =
                "checkout.html";
        }
    );
}


// ===============================
// INITIALIZE
// ===============================

loadProducts();

updateCart();