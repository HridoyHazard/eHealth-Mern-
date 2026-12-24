import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import app from "../app.js";

test("GET /api/config/paypal returns a clientId string", async () => {
  const res = await request(app).get("/api/config/paypal");
  assert.equal(res.status, 200);
  assert.equal(typeof res.body.clientId, "string");
});
