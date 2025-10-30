/**
 * Test script for authentication flow
 * Run with: node test-auth.js
 */

const testRegistration = async () => {
  const registerData = {
    email: "test@example.com",
    password: "Test123!@#",
    name: "Test User"
  };

  console.log("🧪 Testing Registration...");
  console.log("POST http://localhost:8000/api/auth/register");
  console.log("Body:", JSON.stringify(registerData, null, 2));

  try {
    const response = await fetch("http://localhost:8000/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(registerData),
      credentials: "include",
    });

    const data = await response.json();

    if (response.ok) {
      console.log("✅ Registration successful!");
      console.log("Response:", JSON.stringify(data, null, 2));
      return true;
    } else {
      console.log("❌ Registration failed!");
      console.log("Status:", response.status);
      console.log("Response:", JSON.stringify(data, null, 2));
      return false;
    }
  } catch (error) {
    console.error("❌ Network error:", error.message);
    return false;
  }
};

const testLogin = async () => {
  const loginData = {
    email: "test@example.com",
    password: "Test123!@#"
  };

  console.log("\n🧪 Testing Login...");
  console.log("POST http://localhost:8000/api/auth/login");
  console.log("Body:", JSON.stringify(loginData, null, 2));

  try {
    const response = await fetch("http://localhost:8000/api/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(loginData),
      credentials: "include",
    });

    const data = await response.json();

    if (response.ok) {
      console.log("✅ Login successful!");
      console.log("Response:", JSON.stringify(data, null, 2));
      return true;
    } else {
      console.log("❌ Login failed!");
      console.log("Status:", response.status);
      console.log("Response:", JSON.stringify(data, null, 2));
      return false;
    }
  } catch (error) {
    console.error("❌ Network error:", error.message);
    return false;
  }
};

const runTests = async () => {
  console.log("🚀 Starting Authentication Tests\n");
  console.log("=" .repeat(50));

  const registerSuccess = await testRegistration();

  if (registerSuccess) {
    await testLogin();
  } else {
    console.log("\n⚠️  Skipping login test due to registration failure");
  }

  console.log("\n" + "=".repeat(50));
  console.log("✨ Tests completed!\n");
};

runTests();
