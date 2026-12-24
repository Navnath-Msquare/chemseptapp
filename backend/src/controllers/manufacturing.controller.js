import { Product } from '../models/Product.model.js';
import { ProductionOrder } from '../models/ProductionOrder.model.js';
import { Inventory } from '../models/Inventory.model.js';
import { PurchaseOrder } from '../models/PurchaseOrder.model.js';
import { QualityInspection } from '../models/QualityInspection.model.js';
import { Machine } from '../models/Machine.model.js';
import { ApiResponse } from '../utils/apiResponse.js';

// Products
export const getProducts = async (req, res) => {
  try {
    const products = await Product.find({ companyId: req.user.companyId });
    return ApiResponse.success(res, 'Products fetched', products);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const createProduct = async (req, res) => {
  try {
    const product = await Product.create({ ...req.body, companyId: req.user.companyId });
    return ApiResponse.success(res, 'Product created', product, null, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

// Production Orders
export const getProductionOrders = async (req, res) => {
  try {
    const orders = await ProductionOrder.find({ companyId: req.user.companyId }).sort({ createdAt: -1 });
    return ApiResponse.success(res, 'Production orders fetched', orders);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const createProductionOrder = async (req, res) => {
  try {
    const order = await ProductionOrder.create({ ...req.body, companyId: req.user.companyId });
    return ApiResponse.success(res, 'Production order created', order, null, 201);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

// Inventory
export const getInventory = async (req, res) => {
  try {
    const items = await Inventory.find({ companyId: req.user.companyId });
    return ApiResponse.success(res, 'Inventory items fetched', items);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

export const recordInventoryTransaction = async (req, res) => {
  try {
    const { id } = req.params;
    const { type, quantity, remarks, referenceId } = req.body;
    const item = await Inventory.findOne({ _id: id, companyId: req.user.companyId });
    if (!item) return ApiResponse.error(res, 'Item not found', [], 404);

    const qty = Number(quantity);
    if (type === 'OUT' && item.stockOnHand < qty) {
      return ApiResponse.error(res, 'Insufficient stock balance on hand', [], 400);
    }

    if (type === 'IN') item.stockOnHand += qty;
    else if (type === 'OUT') item.stockOnHand -= qty;
    else if (type === 'ADJUSTMENT') item.stockOnHand = qty;

    item.status = item.stockOnHand <= item.reorderLevel / 2 ? 'Critical' : item.stockOnHand <= item.reorderLevel ? 'Low Stock' : 'Optimal';
    item.transactions.push({ type, quantity: qty, remarks, referenceId });
    await item.save();

    return ApiResponse.success(res, 'Inventory stock updated', item);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

// Purchase
export const getPurchaseOrders = async (req, res) => {
  try {
    const pos = await PurchaseOrder.find({ companyId: req.user.companyId }).sort({ createdAt: -1 });
    return ApiResponse.success(res, 'Purchase orders fetched', pos);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

// Quality
export const getQualityInspections = async (req, res) => {
  try {
    const qa = await QualityInspection.find({ companyId: req.user.companyId }).sort({ createdAt: -1 });
    return ApiResponse.success(res, 'Quality inspections fetched', qa);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

// Machine Maintenance
export const getMachines = async (req, res) => {
  try {
    const machines = await Machine.find({ companyId: req.user.companyId });
    return ApiResponse.success(res, 'Machines fetched', machines);
  } catch (error) {
    return ApiResponse.error(res, error.message, [], 500);
  }
};

