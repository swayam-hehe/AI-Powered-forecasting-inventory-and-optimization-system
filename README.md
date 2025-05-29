# AI Powered forecasting, inventory and optimization system


<div align="center">

[![Warehouse Optimization Platform Walkthrough](./demo.gif)](./demo.mp4)

<p align="center">
  <a href="./demo.mp4"><strong>Watch High-Definition Video Walkthrough (demo.mp4)</strong></a>
</p>

</div>

AI Powered forecasting, inventory and optimization system is a comprehensive, enterprise-level AI solution designed to revolutionize fresh food inventory management. Built as a part of the **Walmart Sparkathon Initiative**, the platform unifies the supply chain — from vendors to retail staff — using advanced predictive analytics, autonomous vision systems, and federated learning to eliminate waste and maximize delivery value.

Smartstock is built around a practical operations problem: decisions in supply chains often break down because system data and physical reality drift apart. Teams may know what the ERP says is in stock, but they still struggle with:

- delayed or inaccurate inventory visibility
- slow reaction to demand spikes and regional events
- poor coordination between stores, warehouses, and vendors
- shrinkage from missed scans or checkout mismatch
- manual verification work that does not scale

Smartstock addresses that gap with a platform that combines predictive analytics and visual verification.

## Core Capabilities

### 1. Operational Alerts

The alerts workspace surfaces urgent operational issues that require human attention, including:

- imminent stockouts
- checkout anomalies
- logistics delays
- forecast instability
- model or system drift

This helps teams move from passive reporting to active triage.

### 2. Stock Rebalancing

Smartstock identifies opportunities to move inventory between locations when some nodes have excess stock and others face shortages. This is especially useful for perishables and fast-moving goods where delay directly increases waste or lost sales.

### 3. Logistics Visibility

The logistics layer tracks movement of goods between warehouses and stores, highlights delay risk, and provides a more operationally useful picture of transfer status than static shipment logs.

### 4. Federated Learning Workspace

The federated learning panel demonstrates how model updates can be coordinated across distributed nodes without centralizing all local data. This supports privacy-aware AI improvement in a multi-store environment.

### 5. Event, Trend, and Weather Intelligence

Smartstock includes intelligence modules that estimate demand changes from:

- local and regional events
- category momentum and trend shifts
- weather conditions and spoilage-related risk

Together, these modules support more accurate replenishment and planning decisions.

### 6. Checkout Vision

Checkout Vision is the newest integrated feature in Smartstock. It uses computer vision and multimodal classification to verify products present in a checkout or shelf-style image.

The pipeline works in three steps:

1. detect products using YOLO
2. extract visible packaging text using OCR
3. classify each product using a multimodal model that combines image and text features

The result is rendered directly inside the Smartstock frontend and includes:

- annotated image with bounding boxes
- detected item counts
- crop-level evidence cards
- OCR text
- confidence scores

This feature helps bridge the gap between visual verification and inventory operations.

## Technology Stack

### Frontend

- React
- Vite
- Tailwind CSS
- React Router
- component-driven UI patterns

### Backend

- Node.js
- Express
- REST APIs for module access and ML orchestration

### ML / Vision

- Python
- YOLO for product detection
- EasyOCR for text extraction
- PyTorch for multimodal inference
- ResNet50 as image encoder
- DistilBERT as text encoder

## Repository Structure

```text
Warehouse_Optimisation/
  backend/
    controllers/
    routes/
    services/
    ml/
      checkout_vision/
      event_intelligence/
      trend_intelligence/
      weather_intelligence/
      federated/
  frontend/
