import request from "supertest";
import * as bcrypt from "bcryptjs";
import app from "../src/app";
import MemberModel from "../src/schema/Member.model";
import ProductModel from "../src/schema/Product.model";
import { MemberType } from "../src/libs/enums/member.enum";
import { resetDemoData, saveDemoSnapshot } from "../src/libs/utils/demoReset";
import { clearDb, connectDb, createProduct, disconnectDb } from "./helpers";

beforeAll(connectDb);
afterEach(clearDb);
afterAll(disconnectDb);

const demoAdminAgent = async () => {
  await MemberModel.create({
    memberType: MemberType.DEMO_ADMIN,
    memberNick: "demo",
    memberPhone: "000-0000-0000",
    memberPassword: await bcrypt.hash("demo1234", 4),
  });
  const agent = request.agent(app);
  await agent.post("/admin/login").type("form").send({ memberNick: "demo", memberPassword: "demo1234" });
  return agent;
};

describe("Read-only demo admin", () => {
  it("can open admin pages", async () => {
    const agent = await demoAdminAgent();
    const res = await agent.get("/admin/product/all");
    expect(res.status).toBe(200);
    expect(res.text).toContain("Demo account");
  });

  it("cannot change anything", async () => {
    const agent = await demoAdminAgent();
    const dish = await createProduct(10000);

    const res = await agent.post(`/admin/product/${dish._id}`).send({ productPrice: 1 });
    expect(res.status).toBe(403);
    expect(res.body.demo).toBe(true);
    expect((await ProductModel.findById(dish._id))?.productPrice).toBe(10000);

    expect((await agent.post("/admin/user/edit").send({ _id: dish._id })).status).toBe(403);
  });
});

describe("Phone numbers in the admin panel", () => {
  const createCustomer = () =>
    MemberModel.create({ memberNick: "customer", memberPhone: "01012345678", memberPassword: "hash" });

  it("are hidden from the public demo admin", async () => {
    await createCustomer();
    const agent = await demoAdminAgent();
    const res = await agent.get("/admin/user/all");
    expect(res.text).toContain("customer");
    expect(res.text).not.toContain("01012345678");
  });

  it("are visible to the real admin", async () => {
    await createCustomer();
    await MemberModel.create({
      memberType: MemberType.ADMIN,
      memberNick: "owner",
      memberPhone: "01099998888",
      memberPassword: await bcrypt.hash("1234", 4),
    });
    const agent = request.agent(app);
    await agent.post("/admin/login").type("form").send({ memberNick: "owner", memberPassword: "1234" });
    const res = await agent.get("/admin/user/all");
    expect(res.text).toContain("01012345678");
  });
});

describe("Daily demo reset", () => {
  it("restores the saved snapshot", async () => {
    const dish = await createProduct(10000, "Burger");
    await saveDemoSnapshot();

    await ProductModel.updateOne({ _id: dish._id }, { productPrice: 1 });
    await createProduct(5000, "Added by a visitor");

    expect(await resetDemoData()).toBe(true);
    const products = await ProductModel.find();
    expect(products).toHaveLength(1);
    expect(products[0].productPrice).toBe(10000);
  });
});
