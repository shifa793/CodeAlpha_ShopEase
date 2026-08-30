const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("login-message");

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email =
        document.getElementById("email").value.trim();

    const password =
        document.getElementById("password").value;

    loginMessage.textContent = "Logging in...";

    try {

        const response = await fetch("/api/login", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                email: email,
                password: password
            })

        });

        const data = await response.json();

        if (!response.ok) {

            loginMessage.textContent =
                data.message || "Login failed.";

            return;
        }

        // Save JWT
        localStorage.setItem(
            "token",
            data.token
        );

        loginMessage.textContent =
            "Login successful!";

        // Go home
        setTimeout(() => {

            window.location.href =
                "index.html";

        }, 500);

    } catch (error) {

        console.error("Login error:", error);

        loginMessage.textContent =
            "Unable to connect to server.";
    }

});