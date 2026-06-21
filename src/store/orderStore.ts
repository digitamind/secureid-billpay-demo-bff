import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BillOrder } from '../types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_FILE = join(__dirname, '../../data/orders.json');

class OrderStore {
  private orders = new Map<string, BillOrder>();

  constructor() {
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    if (!existsSync(DATA_FILE)) {
      return;
    }
    try {
      const raw = readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as BillOrder[];
      for (const order of parsed) {
        this.orders.set(order.orderId, order);
      }
    } catch {
      // Demo store — ignore corrupt file
    }
  }

  private persist(): void {
    const dir = dirname(DATA_FILE);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    writeFileSync(DATA_FILE, JSON.stringify([...this.orders.values()], null, 2));
  }

  save(order: BillOrder): BillOrder {
    this.orders.set(order.orderId, order);
    this.persist();
    return order;
  }

  get(orderId: string): BillOrder | undefined {
    return this.orders.get(orderId);
  }

  update(orderId: string, patch: Partial<BillOrder>): BillOrder | undefined {
    const existing = this.orders.get(orderId);
    if (!existing) {
      return undefined;
    }
    const updated: BillOrder = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.orders.set(orderId, updated);
    this.persist();
    return updated;
  }

  list(): BillOrder[] {
    return [...this.orders.values()].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }
}

export const orderStore = new OrderStore();
