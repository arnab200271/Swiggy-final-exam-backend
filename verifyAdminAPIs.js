const mongoose = require("mongoose");
const http = require("http");
require("dotenv").config();

const UserModel = require("./app/model/Usermodel");
const RestaurantModel = require("./app/model/restruranModel");
const FoodItemModel = require("./app/model/foodItemModel");
const OrderModel = require("./app/model/orderModel");
const CategoryModel = require("./app/model/categoryModel");

const PORT = 9898;
const BASE_URL = `http://localhost:${PORT}/api/v1`;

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

async function runAdminVerification() {
  console.log("Connecting to Database...");
  await mongoose.connect(process.env.MONGODB_URL);
  console.log("Connected successfully! Cleaning up test data...");

  const adminEmail = "admin_test_adm@example.com";
  const customerEmail = "customer_test_adm@example.com";
  const ownerEmail = "owner_test_adm@example.com";

  await UserModel.deleteMany({ email: { $in: [adminEmail, customerEmail, ownerEmail] } });
  await RestaurantModel.deleteMany({ name: /Admin Test/ });
  await FoodItemModel.deleteMany({ name: /Adm Food/ });
  await CategoryModel.deleteMany({ name: /TestCategory/ });
  await OrderModel.deleteMany({});

  console.log("Cleanup finished.");

  // 1. REGISTER USERS
  console.log("\n--- Registering Users (Admin, Owner, Customer) ---");
  await apiRequest("POST", "/register", { name: "Test Admin", email: adminEmail, password: "Password123" });
  await apiRequest("POST", "/register", { name: "Test Owner", email: ownerEmail, password: "Password123" });
  await apiRequest("POST", "/register", { name: "Test Customer", email: customerEmail, password: "Password123" });

  const dbAdmin = await UserModel.findOne({ email: adminEmail });
  dbAdmin.role = "admin";
  dbAdmin.is_verifyed = true;
  await dbAdmin.save();

  const dbOwner = await UserModel.findOne({ email: ownerEmail });
  dbOwner.role = "owner";
  dbOwner.is_verifyed = true;
  await dbOwner.save();

  const dbCustomer = await UserModel.findOne({ email: customerEmail });
  dbCustomer.role = "user";
  dbCustomer.is_verifyed = true;
  await dbCustomer.save();

  // 2. LOGIN TO GET TOKENS
  const loginAdmin = await apiRequest("POST", "/login", { email: adminEmail, password: "Password123" });
  const adminToken = loginAdmin.body.token;

  const loginOwner = await apiRequest("POST", "/login", { email: ownerEmail, password: "Password123" });
  const ownerToken = loginOwner.body.token;

  const loginCustomer = await apiRequest("POST", "/login", { email: customerEmail, password: "Password123" });
  const customerToken = loginCustomer.body.token;

  // 3. SET UP OWNER'S RESTAURANTS & FOOD (for analytics & deletion test)
  console.log("\n--- Setting up Owner Restaurant and Food Item ---");
  const restRes = await apiRequest("POST", "/owner/restaurants", {
    name: "Admin Test Restaurant",
    description: "A restaurant for testing admin cascade delete",
    address: "999 Admin Boulevard",
    cuisine: "Fast Food",
  }, { Authorization: `Bearer ${ownerToken}` });
  const restId = restRes.body.data._id;

  const foodRes = await apiRequest("POST", "/owner/food-items", {
    name: "Adm Food Burger",
    price: 150,
    category: "Main Course",
    restaurantId: restId,
  }, { Authorization: `Bearer ${ownerToken}` });
  const foodId = foodRes.body.data._id;

  // Place a mock order
  const mockOrder = new OrderModel({
    restaurant: restId,
    customer: dbCustomer._id,
    items: [{ foodItem: foodId, quantity: 2, price: 150 }],
    totalAmount: 300,
    status: "Delivered", // Delivered status to check revenue analytics
    deliveryAddress: "123 Customer lane",
    paymentStatus: "Paid",
    owner: dbOwner._id,
  });
  await mockOrder.save();

  console.log("Mock data set up. Restaurant:", restId, "Food Item:", foodId, "Order placed (Delivered).");

  // 4. ADMIN USER MANAGEMENT
  console.log("\n--- Testing Admin User Management (List & Block/Unblock) ---");
  const listUsers = await apiRequest("GET", "/admin/users", null, { Authorization: `Bearer ${adminToken}` });
  console.log("Admin list users count:", listUsers.body.count);
  if (listUsers.body.count < 3) throw new Error("Admin list users count failed");

  // Block Customer
  const blockRes = await apiRequest("PUT", `/admin/users/${dbCustomer._id}/block`, null, { Authorization: `Bearer ${adminToken}` });
  console.log("Block customer status:", blockRes.status, "isBlocked flag:", blockRes.body.data.isBlocked);
  if (blockRes.status !== 200 || !blockRes.body.data.isBlocked) {
    throw new Error("Blocking customer failed");
  }

  // Attempt login with blocked Customer -> Should fail
  const blockedLogin = await apiRequest("POST", "/login", { email: customerEmail, password: "Password123" });
  console.log("Blocked Customer login status (should be 403):", blockedLogin.status);
  if (blockedLogin.status !== 403) {
    throw new Error("Security breach: Blocked user allowed to log in!");
  }

  // Attempt API request with old token -> Should fail
  const blockedApi = await apiRequest("GET", "/restaurants", null, { Authorization: `Bearer ${customerToken}` });
  console.log("Blocked Customer API access status (should be 403):", blockedApi.status);
  if (blockedApi.status !== 403) {
    throw new Error("Security breach: Blocked user allowed to access protected endpoints!");
  }

  // Unblock Customer
  const unblockRes = await apiRequest("PUT", `/admin/users/${dbCustomer._id}/unblock`, null, { Authorization: `Bearer ${adminToken}` });
  console.log("Unblock customer status:", unblockRes.status, "isBlocked flag:", unblockRes.body.data.isBlocked);
  if (unblockRes.status !== 200 || unblockRes.body.data.isBlocked) {
    throw new Error("Unblocking customer failed");
  }

  // Re-attempt API request with token -> Should succeed
  const unblockedApi = await apiRequest("GET", "/restaurants", null, { Authorization: `Bearer ${customerToken}` });
  console.log("Unblocked Customer API access status:", unblockedApi.status);
  if (unblockedApi.status !== 200) {
    throw new Error("Unblocked customer was still denied access!");
  }

  // 5. ADMIN CATEGORY MANAGEMENT
  console.log("\n--- Testing Admin Food Category CRUD ---");
  const createCat = await apiRequest("POST", "/admin/categories", {
    name: "TestCategory Italian",
    description: "Pasta, Pizza, Lasagna",
  }, { Authorization: `Bearer ${adminToken}` });
  console.log("Create Category status:", createCat.status);
  const catId = createCat.body.data._id;

  const updateCat = await apiRequest("PUT", `/admin/categories/${catId}`, {
    name: "TestCategory Italian & continental",
  }, { Authorization: `Bearer ${adminToken}` });
  console.log("Update Category status:", updateCat.status, "new name:", updateCat.body.data.name);

  const getCats = await apiRequest("GET", "/admin/categories", null, { Authorization: `Bearer ${adminToken}` });
  console.log("Get Categories count:", getCats.body.count);

  const deleteCat = await apiRequest("DELETE", `/admin/categories/${catId}`, null, { Authorization: `Bearer ${adminToken}` });
  console.log("Delete Category status:", deleteCat.status);

  // 6. ADMIN RESTAURANT & ORDER VIEWING
  console.log("\n--- Testing Admin Restaurants and Orders Views ---");
  const viewRestaurants = await apiRequest("GET", "/admin/restaurants", null, { Authorization: `Bearer ${adminToken}` });
  console.log("Admin view restaurants count:", viewRestaurants.body.count);

  const viewOrders = await apiRequest("GET", "/admin/orders", null, { Authorization: `Bearer ${adminToken}` });
  console.log("Admin view orders count:", viewOrders.body.count);

  // 7. ADMIN ANALYTICS DASHBOARD
  console.log("\n--- Testing Platform Analytics Dashboard ---");
  const analytics = await apiRequest("GET", "/admin/analytics", null, { Authorization: `Bearer ${adminToken}` });
  console.log("Analytics status:", analytics.status);
  console.log("Total Users count:", analytics.body.data.users.total);
  console.log("Total Revenue (Delivered Orders):", analytics.body.data.totalRevenue);
  if (analytics.body.data.totalRevenue !== 300) {
    throw new Error(`Analytics total revenue incorrect! Expected 300, got ${analytics.body.data.totalRevenue}`);
  }

  // 8. RESTRICTED BOUNDARIES (CUSTOMER CANNOT DO ADMIN ACTIONS)
  console.log("\n--- Testing Security Boundary Controls ---");
  const customerListUsers = await apiRequest("GET", "/admin/users", null, { Authorization: `Bearer ${customerToken}` });
  console.log("Customer trying to list users (should be 403):", customerListUsers.status);
  if (customerListUsers.status !== 403) {
    throw new Error("Security breach: Customer was allowed to list all users!");
  }

  const customerGetAnalytics = await apiRequest("GET", "/admin/analytics", null, { Authorization: `Bearer ${customerToken}` });
  console.log("Customer trying to get analytics (should be 403):", customerGetAnalytics.status);
  if (customerGetAnalytics.status !== 403) {
    throw new Error("Security breach: Customer was allowed to view analytics!");
  }

  // 9. ADMIN CASCADE RESTAURANT DELETION
  console.log("\n--- Testing Admin Restaurant Delete and Menu Cascade Cleanup ---");
  const deleteRest = await apiRequest("DELETE", `/admin/restaurants/${restId}`, null, { Authorization: `Bearer ${adminToken}` });
  console.log("Admin delete restaurant status:", deleteRest.status);
  if (deleteRest.status !== 200) {
    throw new Error("Admin failed to delete restaurant");
  }

  // Check database if Restaurant is deleted
  const checkRest = await RestaurantModel.findById(restId);
  const checkFood = await FoodItemModel.findOne({ restaurant: restId });
  console.log("Restaurant deleted verification (should be null):", checkRest);
  console.log("Associated Food Item cascade deleted verification (should be null):", checkFood);
  if (checkRest !== null || checkFood !== null) {
    throw new Error("Restaurant cascade delete failed to clean up restaurant or associated food items!");
  }

  console.log("\n==============================================");
  console.log("ALL PLATFORM ADMIN API VERIFICATIONS PASSED!");
  console.log("==============================================");

  await mongoose.disconnect();
  process.exit(0);
}

runAdminVerification().catch((err) => {
  console.error("Verification failed:", err);
  mongoose.disconnect().then(() => {
    process.exit(1);
  });
});
