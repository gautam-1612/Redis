
import { pool } from "../db/pool.js";
import { redisClient } from "../redis/client.js";

function mapProductRow(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    category: row.category,
    stock: row.stock,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

// =============================

// setting redis key and ttl 
  const PRODUCTS_ALL_CACHE_KEY = "products:all";
  const PRODUCTS_ALL_CACHE_TTL = 60

  function getProductCacheKey(productId){
    return `products:id${productId}`     // products:id:500 where 500 is productID
  }

  const deleteAllProductsCache = async () => {
    await redisClient.del(PRODUCTS_ALL_CACHE_KEY);
    console.log("cache deleted: products:all");
  }

  const deleteSingleProductCache = async (id) => {
    const cacheKey = getProductCacheKey(id);
    await redisClient.del(cacheKey);
    console.log("cache deleted: products:id");
  }

//  ============================

export async function fetchAllProductsFromDatabase(filters) {
  let query = "SELECT * FROM products WHERE 1=1";
  const values = [];

  if (filters.category) {
    values.push(filters.category);
    query += ` AND LOWER(category) = LOWER($${values.length})`;
  }

  if (filters.search) {
    values.push(`%${filters.search}%`);
    query += ` AND (LOWER(name) LIKE LOWER($${values.length}) OR LOWER(description) LIKE LOWER($${values.length}))`;
  }

  query += " ORDER BY id ASC";
  const result = await pool.query(query, values);
  return result.rows.map(mapProductRow);
}

// redis implementation

export async function getAllProducts(filters) {
  const hasFilters = filters?.category || filters?.search;

  if(hasFilters){
    console.log("cache bypass as filter is there.")  // Every filter combination requires a separate redis key (not possible)
    return fetchAllProductsFromDatabase(filters)
  }


  // redis stores a tempory copy of data od postdress db - redis is not a source of truth its postgress db

  const cachedProducts = await redisClient.get(PRODUCTS_ALL_CACHE_KEY)

  if(cachedProducts){
    console.log("cache hit: products:all")
    return JSON.parse(cachedProducts)
  }
   
  console.log("cache miss: products:all")

  const products = await fetchAllProductsFromDatabase(filters)

  await redisClient.setEx(PRODUCTS_ALL_CACHE_KEY, PRODUCTS_ALL_CACHE_TTL, JSON.stringify(products));

  console.log("cache set : products:all");

  return products

}



export async function fetchSingleProductfromDB(id) {
  const result = await pool.query("SELECT * FROM products WHERE id = $1", [id]);
  if (result.rows.length === 0) return null;
  return mapProductRow(result.rows[0]);
}

export async function getProductById(id) {

  const PRODUCT_ID_CACHE_KEY = getProductCacheKey(id);

  let cachedProduct = await redisClient.get(PRODUCT_ID_CACHE_KEY);
  if(cachedProduct){
    console.log("cache hit: product:id");
    return JSON.parse(cachedProduct);
  }

  console.log("cache miss: product:id")

  const product = await fetchSingleProductfromDB(id);
  if(!product) return null;

  await redisClient.setEx(PRODUCT_ID_CACHE_KEY, 300, JSON.stringify(product));

  console.log("cache set: product:Id")
  return product;
}

export async function createProduct(input) {
  const result = await pool.query(
    `INSERT INTO products (name, description, price, category, stock)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [input.name, input.description, input.price, input.category, input.stock]
  );

  const newlyCreatedProduct = mapProductRow(result.rows[0]);
  await deleteAllProductsCache(); // Invalidate the cache for all products
  return newlyCreatedProduct;
}


export async function updateProduct(id, input) {
  const existing = await fetchSingleProductfromDB(id);
  if (!existing) return null;

  const name = input.name ?? existing.name;
  const description = input.description ?? existing.description;
  const price = input.price ?? existing.price;
  const category = input.category ?? existing.category;
  const stock = input.stock ?? existing.stock;

  const result = await pool.query(
    `UPDATE products
     SET name = $1,
         description = $2,
         price = $3,
         category = $4,
         stock = $5,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $6
     RETURNING *`,
    [name, description, price, category, stock, id]
  );

  const updatedProduct = mapProductRow(result.rows[0]);
  await deleteAllProductsCache(); // Invalidate the cache for all products
  await deleteSingleProductCache(id); // Invalidate the cache for updated product.
  
  return updatedProduct;
} 


