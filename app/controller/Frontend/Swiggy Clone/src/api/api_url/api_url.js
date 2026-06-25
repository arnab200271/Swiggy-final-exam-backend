const base_url = "http://localhost:9898/api/v1";
export const end_point = {
  //register
  register: "/register",
  verify: "/verify",
  login: "/login",
  //owner api
  createresturan: "/create/restaurants",
  updateresturan: "/restaurants/:id",
  getresturan: "/getmy/restaurants",

  //fooditem
  addFooditem: "/food-items",
  updatefooditems: "/food-items/:id",
  deletefooditems: "/food-items/:id",
  getmyfooditems: "/getmy/food-items",
  //order Routes
  getincomingorder: "/getincoming/orders",
  updateorderstatus: "/orders/:id/status",
  //user api
  getallResturantpublic: "/customer/restaurants",
  getresturantDetails: "/customer/restaurants/:id",
  // Food item browsing & searching
  foodItems: "/food-items",
  //Cart management
  getCart: "/cart",
  addtocart: "/cart/items",
  removecart: "/cart/items/:foodItemId",
  clearcart: "/clear/cart",
};
