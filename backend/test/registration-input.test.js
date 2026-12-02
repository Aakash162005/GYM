import assert from "node:assert/strict";
import test from "node:test";
import { registerBody } from "../src/validators/schemas.js";

const validRegistration = {
  fullName: "Asha Sharma",
  mobileNumber: "1234567890",
  password: "example-strong-password",
};

test("member signup accepts only name, mobile number, and password", () => {
  assert.equal(registerBody.safeParse(validRegistration).success, true);
});

test("member signup requires a valid mobile number", () => {
  assert.equal(registerBody.safeParse({ ...validRegistration, mobileNumber: "123456789" }).success, false);
  assert.equal(registerBody.safeParse({ ...validRegistration, mobileNumber: "12345678901" }).success, false);
  assert.equal(registerBody.safeParse({ fullName: validRegistration.fullName, password: validRegistration.password }).success, false);
});

test("member signup rejects other submitted information", () => {
  assert.equal(registerBody.safeParse({ ...validRegistration, email: "asha@example.test" }).success, false);
  assert.equal(registerBody.safeParse({ ...validRegistration, whatsappConsent: true }).success, false);
});
