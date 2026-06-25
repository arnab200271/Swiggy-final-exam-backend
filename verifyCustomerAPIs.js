const mongoose = require("mongoose");
const http = require("http");
require("dotenv").config();

const UserModel = require("./app/model/Usermodel");
const RestaurantModel = require("./app/model/restruranModel");
const FoodItemModel = require("./app/model/foodItemModel");
const OrderModel = require("./app/model/orderModel");
const CartModel = require("./app/model/cartModel");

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

async function runCustomerVerification() {
  console.log("Connecting to Database...");
  await mongoose.connect(process.env.MONGODB_URL);
  console.log("Connected successfully! Cleaning up test data...");

  const ownerEmail = "owner_cust_test@example.com";
  const customerEmail = "customer_cust_test@example.com";

  await UserModel.deleteMany({ email: { $in: [ownerEmail, customerEmail] } });
  await RestaurantModel.deleteMany({ name: /Customer Test/ });
  await FoodItemModel.deleteMany({ name: /Cust Food/ });
  await OrderModel.deleteMany({});
  await CartModel.deleteMany({});

  console.log("Cleanup finished.");

  // 1. REGISTER USERS
  console.log("\n--- Registering Owner and Customer ---");
  await apiRequest("POST", "/register", {
    name: "Test Owner",
    email: ownerEmail,
    password: "Password123",
  });
  await apiRequest("POST", "/register", {
    name: "Test Customer",
    email: customerEmail,
    password: "Password123",
  });

  const dbOwner = await UserModel.findOne({ email: ownerEmail });
  dbOwner.role = "owner";
  dbOwner.is_verifyed = true;
  await dbOwner.save();

  const dbCustomer = await UserModel.findOne({ email: customerEmail });
  dbCustomer.role = "user"; // Customer role
  dbCustomer.is_verifyed = true;
  await dbCustomer.save();

  // 2. LOGIN TO GET TOKENS
  const loginResOwner = await apiRequest("POST", "/login", {
    email: ownerEmail,
    password: "Password123",
  });
  const ownerToken = loginResOwner.body.token;

  const loginResCustomer = await apiRequest("POST", "/login", {
    email: customerEmail,
    password: "Password123",
  });
  const customerToken = loginResCustomer.body.token;

  // 3. SET UP OWNER'S RESTAURANTS & FOOD
  console.log("\n--- Setting up Restaurants and Food Items (Owner) ---");
  
  // Restaurant 1: Fast Food
  const rest1 = await apiRequest("POST", "/owner/restaurants", {
    name: "Customer Test Fast Food",
    description: "Burgers and fries",
    address: "101 Burger Avenue",
    cuisine: "American, Fast Food",
  }, { Authorization: `Bearer ${ownerToken}` });
  const restId1 = rest1.body.data._id;

  // Restaurant 2: Cafe
  const rest2 = await apiRequest("POST", "/owner/restaurants", {
    name: "Customer Test Cafe",
    description: "Coffee and cakes",
    address: "202 Coffee Street",
    cuisine: "Cafe, Continental",
  }, { Authorization: `Bearer ${ownerToken}` });
  const restId2 = rest2.body.data._id;

  // Food Items for Restaurant 1
  const food1 = await apiRequest("POST", "/owner/food-items", {
    name: "Cust Food Burger",
    description: "Cheese burger",
    price: 150,
    category: "Main Course",
    restaurantId: restId1,
  }, { Authorization: `Bearer ${ownerToken}` });
  const foodId1 = food1.body.data._id;

  const food2 = await apiRequest("POST", "/owner/food-items", {
    name: "Cust Food French Fries",
    description: "Crispy salted fries",
    price: 90,
    category: "Starters",
    restaurantId: restId1,
  }, { Authorization: `Bearer ${ownerToken}` });
  const foodId2 = food2.body.data._id;

  // Food Item for Restaurant 2
  const food3 = await apiRequest("POST", "/owner/food-items", {
    name: "Cust Food Cappuccino",
    description: "Hot brewed coffee",
    price: 120,
    category: "Beverages",
    restaurantId: restId2,
  }, { Authorization: `Bearer ${ownerToken}` });
  const foodId3 = food3.body.data._id;

  console.log("Setup complete. Restaurant 1:", restId1, "Restaurant 2:", restId2);

  // 4. BROWSE & FILTER RESTAURANTS (CUSTOMER)
  console.log("\n--- Testing Browse and Filter Restaurants ---");
  const listAll = await apiRequest("GET", "/restaurants", null, { Authorization: `Bearer ${customerToken}` });
  console.log("Browse all restaurants count:", listAll.body.count);
  if (listAll.body.count < 2) throw new Error("Could not browse all restaurants");

  const filterCuisine = await apiRequest("GET", "/restaurants?cuisine=Cafe", null, { Authorization: `Bearer ${customerToken}` });
  console.log("Filter by cuisine Cafe count:", filterCuisine.body.count);
  if (filterCuisine.body.count !== 1 || filterCuisine.body.data[0].name !== "Customer Test Cafe") {
    throw new Error("Cuisine filtering did not work correctly");
  }

  // 5. SEARCH FOOD ITEMS
  console.log("\n--- Testing Search Food Items ---");
  const searchFood = await apiRequest("GET", "/food-items?search=Burger", null, { Authorization: `Bearer ${customerToken}` });
  console.log("Search food by 'Burger' count:", searchFood.body.count);
  if (searchFood.body.count !== 1 || searchFood.body.data[0].name !== "Cust Food Burger") {
    throw new Error("Food searching did not work correctly");
  }

  // 6. ADD TO CART & SINGLE RESTAURANT POLICY
  console.log("\n--- Testing Cart Management & Single Restaurant Policy ---");
  
  // Add Burger (Rest 1)
  const addCart1 = await apiRequest("POST", "/cart/items", {
    foodItemId: foodId1,
    quantity: 2,
  }, { Authorization: `Bearer ${customerToken}` });
  console.log("Add Rest 1 item to cart status:", addCart1.status);
  
  // Try to add Cappuccino (Rest 2) -> Should fail
  const addCartFail = await apiRequest("POST", "/cart/items", {
    foodItemId: foodId3,
    quantity: 1,
  }, { Authorization: `Bearer ${customerToken}` });
  console.log("Add Rest 2 item to cart status (should be 400):", addCartFail.status);
  if (addCartFail.status !== 400) {
    throw new Error("Security check failed: Cart allowed items from multiple restaurants!");
  }

  // Clear cart and add Rest 1 items
  await apiRequest("DELETE", "/cart", null, { Authorization: `Bearer ${customerToken}` });
  await apiRequest("POST", "/cart/items", { foodItemId: foodId1, quantity: 2 }, { Authorization: `Bearer ${customerToken}` });
  const finalCart = await apiRequest("POST", "/cart/items", { foodItemId: foodId2, quantity: 1 }, { Authorization: `Bearer ${customerToken}` });
  console.log("Final Cart items count:", finalCart.body.data.items.length);
  if (finalCart.body.data.items.length !== 2) {
    throw new Error("Adding multiple items from the same restaurant to cart failed");
  }

  // Update Cart Quantity
  console.log("\n--- Testing Cart Item Quantity Update ---");
  const updateQty = await apiRequest("PUT", `/cart/items/${foodId1}`, {
    quantity: 3,
  }, { Authorization: `Bearer ${customerToken}` });
  console.log("Update Burger quantity status:", updateQty.status);
  const burgerItem = updateQty.body.data.items.find(i => i.foodItem._id.toString() === foodId1);
  if (burgerItem.quantity !== 3) {
    throw new Error("Updating quantity failed, expected 3, got: " + burgerItem.quantity);
  }

  // 7. PLACE ORDER FROM CART
  console.log("\n--- Testing Order Placement from Cart ---");
  const placeOrderRes = await apiRequest("POST", "/orders", {
    deliveryAddress: "789 Custom Boulevard",
  }, { Authorization: `Bearer ${customerToken}` });
  
  console.log("Place order status:", placeOrderRes.status);
  if (placeOrderRes.status !== 201) {
    throw new Error("Failed to place order: " + JSON.stringify(placeOrderRes.body));
  }

  const orderId = placeOrderRes.body.data._id;
  const totalAmount = placeOrderRes.body.data.totalAmount;
  console.log("Order placed successfully. Order ID:", orderId, "Total Amount:", totalAmount);
  
  // Total should be: Burger (150 * 3) + Fries (90 * 1) = 450 + 90 = 540
  if (totalAmount !== 540) {
    throw new Error(`Total amount incorrect! Expected 540, got ${totalAmount}`);
  }

  // Verify Cart is cleared
  const checkCart = await apiRequest("GET", "/cart", null, { Authorization: `Bearer ${customerToken}` });
  console.log("Cart items count after ordering (should be 0):", checkCart.body.data.items.length);
  if (checkCart.body.data.items.length !== 0) {
    throw new Error("Cart was not cleared after placing the order!");
  }

  // 8. VIEW ORDER HISTORY
  console.log("\n--- Testing Retrieve Order History ---");
  const history = await apiRequest("GET", "/orders", null, { Authorization: `Bearer ${customerToken}` });
  console.log("Order history count:", history.body.count);
  if (history.body.count !== 1) {
    throw new Error("Order history retrieve failed");
  }

  const details = await apiRequest("GET", `/orders/${orderId}`, null, { Authorization: `Bearer ${customerToken}` });
  console.log("Order details status:", details.status);
  if (details.status !== 200) {
    throw new Error("Order details retrieve failed");
  }

  // 9. VERIFY RESTRICTIONS (CUSTOMER CANNOT DO OWNER ACTIONS)
  console.log("\n--- Testing Customer Restrictions ---");
  
  // Create Restaurant (restricted)
  const restRestrict = await apiRequest("POST", "/owner/restaurants", {
    name: "Customer Hacked Rest",
    address: "Hacked lane",
    cuisine: "Hacked",
  }, { Authorization: `Bearer ${customerToken}` });
  console.log("Customer trying to create restaurant (should be 403):", restRestrict.status);
  if (restRestrict.status !== 403) {
    throw new Error("Security breach: Customer was allowed to create a restaurant!");
  }

  // Update status (restricted)
  const updateRestrict = await apiRequest("PUT", `/owner/orders/${orderId}/status`, {
    status: "Preparing",
  }, { Authorization: `Bearer ${customerToken}` });
  console.log("Customer trying to update order status (should be 403):", updateRestrict.status);
  if (updateRestrict.status !== 403) {
    throw new Error("Security breach: Customer was allowed to update order status!");
  }

  console.log("\n==============================================");
  console.log("ALL CUSTOMER (USER) API VERIFICATIONS PASSED!");
  console.log("==============================================");

  await mongoose.disconnect();
  process.exit(0);
}

runCustomerVerification().catch((err) => {
  console.error("Verification failed:", err);
  mongoose.disconnect().then(() => {
    process.exit(1);
  });
});
