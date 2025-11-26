const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

let history = [];
let products = [
    { id: 1, name: "Manzanas", price: 1.20, stock: 50 },
    { id: 2, name: "Leche", price: 0.90, stock: 30 },
    { id: 3, name: "Huevos", price: 2.80, stock: 20 },
];

// Servidor HTTP
const server = http.createServer(app);

// WebSocket
const wss = new WebSocket.Server({ server });

function broadcast(data) {
    const msg = JSON.stringify(data);
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(msg);
        }
    });
}

wss.on("connection", ws => {
    console.log("Cliente conectado al WebSocket");

    // Enviar datos iniciales
    ws.send(JSON.stringify({
        type: "init",
        products: products,
        history: history
    }));
});

// --- Endpoint comprar ---
app.post("/api/buy/:id", (req, res) => {
    const id = parseInt(req.params.id);
    let prod = products.find(p => p.id === id);

    if (!prod) return res.status(404).json({ error: "Producto no encontrado" });
    if (prod.stock <= 0) return res.status(400).json({ error: "Sin stock" });

    prod.stock--;

    let entry = {
        time: new Date().toLocaleString(),
        product: prod.name
    };

    history.push(entry);

    broadcast({ type: "stock_update", product: prod });
    broadcast({ type: "history_update", history: history });

    res.json({ ok: true });
});

// REST para depurar si quieres
app.get("/products", (req, res) => res.json(products));
app.get("/history", (req, res) => res.json(history));

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("Backend en puerto " + PORT));
