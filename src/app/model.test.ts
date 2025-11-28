import { Model, Item } from "../model";

describe("Model Tests", () => {
  let model: Model;

  beforeEach(() => {
    model = new Model();
  });

  test("initializes default values", () => {
    expect(model.availableItems.length).toBe(3);
    expect(model.itemsToAuction).toEqual([]);
    expect(model.soldItems).toEqual([]);
    expect(model.totalFundsRaised).toBe(0);
    expect(model.auctionActive).toBe(false);
    expect(model.auctionClosed).toBe(false);
    expect(model.currentItemIndex).toBeNull();
  });

  test("returns null for invalid current item index", () => {
    model.currentItemIndex = 99;
    expect(model.getCurrentItem()).toBeNull();
  });

  test("returns correct item when index valid", () => {
    const item = new Item("1", "Test Item");
    model.itemsToAuction.push(item);
    model.currentItemIndex = 0;
    expect(model.getCurrentItem()).toBe(item);
  });

  test("sets current item index properly", () => {
    model.setCurrentItemIndex(1);
    expect(model.currentItemIndex).toBe(1);
  });

  test("markAuctionClosed disables active auction and sets closed flag", () => {
    model.auctionActive = true;
    model.markAuctionClosed();
    expect(model.auctionActive).toBe(false);
    expect(model.auctionClosed).toBe(true);
  });

  test("adds sold items and calculates total funds", () => {
    model.soldItems.push({ name: "Item", price: 200, bidder: "Sam" });
    model.totalFundsRaised = 200;
    expect(model.getSoldItems()).toHaveLength(1);
    expect(model.getTotalFunds()).toBe(200);
  });

  test("handles negative or null index safely", () => {
    model.setCurrentItemIndex(-1);
    expect(model.currentItemIndex).toBe(-1);
  });
});

describe("Item Tests", () => {
  test("creates item with defaults", () => {
    const item = new Item("1", "Pen");
    expect(item.description).toBe("");
    expect(item.price).toBe(0);
    expect(item.bidder).toBe("");
    expect(item.highestBid).toBe(0);
  });

  test("creates item with parameters", () => {
    const item = new Item("2", "Laptop", "Gaming", 900);
    expect(item.name).toBe("Laptop");
    expect(item.description).toBe("Gaming");
    expect(item.price).toBe(900);
  });

  test("updates highest bid and bidder", () => {
    const item = new Item("3", "Phone");
    item.highestBid = 250;
    item.bidder = "Alex";
    expect(item.highestBid).toBe(250);
    expect(item.bidder).toBe("Alex");
    
  });
  
});
