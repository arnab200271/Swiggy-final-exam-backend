const mongoose = require("mongoose");
const http = require("http");
require("dotenv").config();

const UserModel = require("./app/model/Usermodel");
const RestaurantModel = require("./app/model/restruranModel");
const FoodItemModel = require("./app/model/foodItemModel");
const OrderModel = require("./app/model/orderModel");

const PORT = 9898;
const BASE_URL = `http://localhost:${PORT}/api/v1`;

// Helper to make API requests using native http module
function apiRequest(method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = `${BASE_URL}${path}`;
    const options = {
      method: method,
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
    };

    const req = http.request(url, options, (res) => {
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => {
        try {
          resolve({
            status: res.statusCode,
            body: data ? JSON.parse(data) : {},
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            rawBody: data,
          });
        }
      });
    });

    req.on("error", (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

// Main verification runner
async function runVerification() {
  console.log("Connecting to Database...");
  await mongoose.connect(process.env.MONGODB_URL);
  console.log("Connected successfully! Cleaning up test users and data...");

  // Clean up existing test data
  const testEmail1 = "owner1_test@example.com";
  const testEmail2 = "owner2_test@example.com";
  const customerEmail = "customer_test@example.com";

  await UserModel.deleteMany({ email: { $in: [testEmail1, testEmail2, customerEmail] } });
  await RestaurantModel.deleteMany({ name: /Test Restaurant/ });
  await FoodItemModel.deleteMany({ name: /Test Food/ });
  await OrderModel.deleteMany({});

  console.log("Cleanup finished.");

  // 1. REGISTER OWNER 1 & OWNER 2 & CUSTOMER
  console.log("\n--- Testing Registration ---");
  const regRes1 = await apiRequest("POST", "/register", {
    name: "Owner One",
    email: testEmail1,
    password: "Password123",
  });
  console.log("Register Owner 1 status:", regRes1.status);
  if (regRes1.status !== 200) {
    throw new Error("Owner 1 registration failed: " + JSON.stringify(regRes1.body));
  }

  const regRes2 = await apiRequest("POST", "/register", {
    name: "Owner Two",
    email: testEmail2,
    password: "Password123",
  });
  console.log("Register Owner 2 status:", regRes2.status);

  // Set the roles to 'owner' directly in the database and verify them
  const dbOwner1 = await UserModel.findOne({ email: testEmail1 });
  dbOwner1.role = "owner";
  dbOwner1.is_verifyed = true;
  await dbOwner1.save();

  const dbOwner2 = await UserModel.findOne({ email: testEmail2 });
  dbOwner2.role = "owner";
  dbOwner2.is_verifyed = true;
  await dbOwner2.save();

  // Create a customer user as well
  const customerUser = new UserModel({
    name: "Customer Guy",
    email: customerEmail,
    password: "Password123",
    role: "user",
    is_verifyed: true,
  });
  await customerUser.save();
  console.log("Created Owner 1, Owner 2, and Customer in DB.");

  // 2. LOGIN OWNER 1 & OWNER 2
  console.log("\n--- Testing Login ---");
  const loginRes1 = await apiRequest("POST", "/login", {
    email: testEmail1,
    password: "Password123",
  });
  console.log("Login Owner 1 status:", loginRes1.status);
  const token1 = loginRes1.body.token;

  const loginRes2 = await apiRequest("POST", "/login", {
    email: testEmail2,
    password: "Password123",
  });
  const token2 = loginRes2.body.token;

  if (!token1 || !token2) {
    throw new Error("Failed to retrieve authentication tokens");
  }

  // 3. CREATE RESTAURANT (OWNER 1)
  console.log("\n--- Testing Restaurant Creation (Owner 1) ---");
  const restCreateRes = await apiRequest("POST", "/owner/restaurants", {
    name: "Test Restaurant One",
    description: "A wonderful test restaurant",
    address: "123 Test Street",
    cuisine: "Indian, Chinese",
  }, {
    "Authorization": `Bearer ${token1}`,
  });
  console.log("Create Restaurant status:", restCreateRes.status);
  if (restCreateRes.status !== 201) {
    throw new Error("Failed to create restaurant: " + JSON.stringify(restCreateRes.body));
  }
  const restaurantId = restCreateRes.body.data._id;
  console.log("Created Restaurant ID:", restaurantId);

  // 4. GET OWN RESTAURANTS (OWNER 1)
  console.log("\n--- Testing Retrieve Restaurants ---");
  const getRestRes1 = await apiRequest("GET", "/owner/restaurants", null, {
    "Authorization": `Bearer ${token1}`,
  });
  console.log("Owner 1 retrieve status:", getRestRes1.status, "count:", getRestRes1.body.count);

  const getRestRes2 = await apiRequest("GET", "/owner/restaurants", null, {
    "Authorization": `Bearer ${token2}`,
  });
  console.log("Owner 2 retrieve status:", getRestRes2.status, "count:", getRestRes2.body.count);

  // 5. UPDATE RESTAURANT & CHECK ISOLATION
  console.log("\n--- Testing Update Restaurant Isolation ---");
  // Owner 2 tries to update Owner 1's restaurant -> Should fail with 403
  const updateRestFail = await apiRequest("PUT", `/owner/restaurants/${restaurantId}`, {
    name: "Hacked Name",
  }, {
    "Authorization": `Bearer ${token2}`,
  });
  console.log("Owner 2 update Owner 1's restaurant status:", updateRestFail.status);
  if (updateRestFail.status !== 403) {
    throw new Error("Security breach: Owner 2 was able to update Owner 1's restaurant!");
  }

  // Owner 1 updates their own restaurant -> Should succeed
  const updateRestSuccess = await apiRequest("PUT", `/owner/restaurants/${restaurantId}`, {
    name: "Test Restaurant One (Updated)",
    cuisine: ["Indian", "Continental"],
  }, {
    "Authorization": `Bearer ${token1}`,
  });
  console.log("Owner 1 update status:", updateRestSuccess.status, "new name:", updateRestSuccess.body.data.name);

  // 6. ADD FOOD ITEMS
  console.log("\n--- Testing Add Food Items ---");
  // Owner 2 tries to add food item to Owner 1's restaurant -> Should fail with 403
  const addFoodFail = await apiRequest("POST", "/owner/food-items", {
    name: "Hacked Food",
    price: 150,
    category: "Main Course",
    restaurantId: restaurantId,
  }, {
    "Authorization": `Bearer ${token2}`,
  });
  console.log("Owner 2 adding food to Owner 1's restaurant status:", addFoodFail.status);
  if (addFoodFail.status !== 403) {
    throw new Error("Security breach: Owner 2 was able to add food to Owner 1's restaurant!");
  }

  // Owner 1 adds food item to their own restaurant -> Should succeed
  const addFoodSuccess = await apiRequest("POST", "/owner/food-items", {
    name: "Test Food Burger",
    description: "Juicy cheese burger",
    price: 199,
    category: "Starters",
    restaurantId: restaurantId,
  }, {
    "Authorization": `Bearer ${token1}`,
  });
  console.log("Owner 1 adding food status:", addFoodSuccess.status);
  const foodItemId = addFoodSuccess.body.data._id;

  // 7. EDIT/DELETE FOOD ITEM ISOLATION
  console.log("\n--- Testing Food Item Update and Delete Isolation ---");
  // Owner 2 tries to update Owner 1's food item -> Should fail with 403
  const updateFoodFail = await apiRequest("PUT", `/owner/food-items/${foodItemId}`, {
    price: 299,
  }, {
    "Authorization": `Bearer ${token2}`,
  });
  console.log("Owner 2 updating Owner 1's food item status:", updateFoodFail.status);
  if (updateFoodFail.status !== 403) {
    throw new Error("Security breach: Owner 2 was able to update Owner 1's food item!");
  }

  // Owner 1 updates their food item -> Should succeed
  const updateFoodSuccess = await apiRequest("PUT", `/owner/food-items/${foodItemId}`, {
    price: 249,
    isAvailable: false,
  }, {
    "Authorization": `Bearer ${token1}`,
  });
  console.log("Owner 1 updating food item status:", updateFoodSuccess.status, "new price:", updateFoodSuccess.body.data.price);

  // 8. ORDERS MANAGEMENT
  console.log("\n--- Testing Order Management ---");
  // Create a mock order directly in the database to test the flow
  const mockOrder = new OrderModel({
    restaurant: restaurantId,
    customer: customerUser._id,
    items: [
      {
        foodItem: foodItemId,
        quantity: 2,
        price: 249,
      },
    ],
    totalAmount: 498,
    status: "Pending",
    deliveryAddress: "456 Customer lane",
    paymentStatus: "Paid",
    owner: dbOwner1._id,
  });
  await mockOrder.save();
  const orderId = mockOrder._id;
  console.log("Mock order created in database. Order ID:", orderId);

  // Owner 2 tries to get orders -> Should see 0 orders or only their own
  const getOrdersOwner2 = await apiRequest("GET", "/owner/orders", null, {
    "Authorization": `Bearer ${token2}`,
  });
  console.log("Owner 2 retrieve orders status:", getOrdersOwner2.status, "count:", getOrdersOwner2.body.count);
  if (getOrdersOwner2.body.count !== 0) {
    throw new Error("Security breach: Owner 2 was able to retrieve Owner 1's orders!");
  }

  // Owner 1 retrieves their orders -> Should see 1 order
  const getOrdersOwner1 = await apiRequest("GET", "/owner/orders", null, {
    "Authorization": `Bearer ${token1}`,
  });
  console.log("Owner 1 retrieve orders status:", getOrdersOwner1.status, "count:", getOrdersOwner1.body.count);
  if (getOrdersOwner1.body.count !== 1) {
    throw new Error("Owner 1 could not retrieve their incoming orders!");
  }

  // Owner 2 tries to update status of Owner 1's order -> Should fail with 403
  const updateOrderStatusFail = await apiRequest("PUT", `/owner/orders/${orderId}/status`, {
    status: "Preparing",
  }, {
    "Authorization": `Bearer ${token2}`,
  });
  console.log("Owner 2 updating Owner 1's order status:", updateOrderStatusFail.status);
  if (updateOrderStatusFail.status !== 403) {
    throw new Error("Security breach: Owner 2 was able to update Owner 1's order status!");
  }

  // Owner 1 updates status: Preparing -> Out for delivery -> Delivered
  const statusFlow = ["Preparing", "Out for delivery", "Delivered"];
  for (const status of statusFlow) {
    const updateRes = await apiRequest("PUT", `/owner/orders/${orderId}/status`, {
      status: status,
    }, {
      "Authorization": `Bearer ${token1}`,
    });
    console.log(`Owner 1 updated status to '${status}' - API response status:`, updateRes.status);
    if (updateRes.status !== 200 || updateRes.body.data.status !== status) {
      throw new Error(`Failed to update order status to ${status}`);
    }
  }

  // 9. CLEANUP FOOD ITEM (DELETE)
  console.log("\n--- Testing Food Item Deletion ---");
  // Owner 2 tries to delete Owner 1's food item -> Should fail with 403
  const deleteFoodFail = await apiRequest("DELETE", `/owner/food-items/${foodItemId}`, null, {
    "Authorization": `Bearer ${token2}`,
  });
  console.log("Owner 2 deleting Owner 1's food item status:", deleteFoodFail.status);
  if (deleteFoodFail.status !== 403) {
    throw new Error("Security breach: Owner 2 was able to delete Owner 1's food item!");
  }

  // Owner 1 deletes food item -> Should succeed
  const deleteFoodSuccess = await apiRequest("DELETE", `/owner/food-items/${foodItemId}`, null, {
    "Authorization": `Bearer ${token1}`,
  });
  console.log("Owner 1 deleting food item status:", deleteFoodSuccess.status);
  if (deleteFoodSuccess.status !== 200) {
    throw new Error("Owner 1 failed to delete their own food item!");
  }

  console.log("\n==============================================");
  console.log("ALL RESTAURANT OWNER API VERIFICATIONS PASSED!");
  console.log("==============================================");
  
  await mongoose.disconnect();
  process.exit(0);
}

runVerification().catch((err) => {
  console.error("Verification failed with error:", err);
  mongoose.disconnect().then(() => {
    process.exit(1);
  });
});
