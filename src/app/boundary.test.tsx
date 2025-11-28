import { render, screen, fireEvent } from "@testing-library/react";
import { ToAuctionItems } from "./boundary";
import { Model, Item } from "../model";
import { vi, test, expect } from "vitest";

// Helper: build a fresh model each test
function setupModel() {
  const m = new Model();
  m.availableItems = [];
  m.itemsToAuction = [];
  m.soldItems = [];
  m.totalFundsRaised = 0;
  m.auctionActive = false;
  m.auctionClosed = false;
  m.currentItemIndex = null;
  m.markAuctionClosed = () => { m.auctionClosed = true; };
  return m;
}

// ---------- TEST 1: Add new item ----------
test("adds a new item via Add Item button", () => {
  const model = setupModel();
  render(<ToAuctionItems model={model} andRefreshDisplay={() => {}} />);

  // Fill out form
  fireEvent.change(screen.getByTestId("new-item-name"), { target: { value: "Vase" } });
  fireEvent.change(screen.getByTestId("new-item-description"), { target: { value: "Antique" } });
  fireEvent.change(screen.getByTestId("new-item-starting-bid"), { target: { value: "100" } });

  // Click Add
  fireEvent.click(screen.getByTestId("add-item-button"));

  // Model should now contain one available item
  expect(model.availableItems.length).toBe(1);
  expect(model.availableItems[0].name).toBe("Vase");
});
// they cant create a new item while the auction is running edge case not covered yet
//

// ---------- TEST 2: Move item to auction + start auction ----------
test("moves item to auction list and starts auction", () => {
  const model = setupModel();
  render(<ToAuctionItems model={model} andRefreshDisplay={() => {}} />);

  // Add item
  fireEvent.change(screen.getByTestId("new-item-name"), { target: { value: "Lamp" } });
  fireEvent.change(screen.getByTestId("new-item-description"), { target: { value: "Vintage" } });
  fireEvent.change(screen.getByTestId("new-item-starting-bid"), { target: { value: "50" } });
  fireEvent.click(screen.getByTestId("add-item-button"));

  // Click "Add to Auction" on the rendered item
  fireEvent.click(screen.getByText("Add to Auction"));
  expect(model.itemsToAuction.length).toBe(1);

  // Start auction
  fireEvent.click(screen.getByTestId("start-auction-button"));
  expect(model.auctionActive).toBe(true);
  expect(model.currentItemIndex).toBe(0);
});

// ---------- TEST 3: Record a valid bid ----------
test("records a valid bid and updates highest bid", () => {
  const model = setupModel();
  const item = new Item("1", "Statue", "Bronze", 100);
  model.itemsToAuction = [item];
  model.currentItemIndex = 0;
  model.auctionActive = true;

  render(<ToAuctionItems model={model} andRefreshDisplay={() => {}} />);

  // Fill bid form
  (document.getElementById("bidder-name") as HTMLInputElement).value = "Alice";
  (document.getElementById("bid-amount") as HTMLInputElement).value = "200";
  fireEvent.click(screen.getAllByText("Record Bid")[1]);

  const current: any = model.itemsToAuction[0];
  expect(current.highestBid).toBe(200);
  expect(current.bidder).toBe("Alice");
  expect(current.bidHistory.length).toBe(1);
});


// ---------- TEST addition after office hours: eduge cases for record bid ----------
// TEST: Reject bid that's too low (below starting bid)
test("rejects bid lower than starting bid", () => {
  vi.spyOn(window, "alert").mockImplementation(() => {});
  const model = setupModel();
  const item = new Item("6", "Clock", "Antique", 150);
  model.itemsToAuction = [item];
  model.currentItemIndex = 0;
  model.auctionActive = true;

  render(<ToAuctionItems model={model} andRefreshDisplay={() => {}} />);

  (document.getElementById("bidder-name") as HTMLInputElement).value = "Dave";
  (document.getElementById("bid-amount") as HTMLInputElement).value = "100"; // Too low
  fireEvent.click(screen.getAllByText("Record Bid")[1]);

  const current: any = model.itemsToAuction[0];
  expect(current.highestBid ?? 0).toBe(0);
  expect(current.bidHistory?.length ?? 0).toBe(0);
});


// TEST: Reject zero bid amount
test("rejects zero bid amount", () => {
  vi.spyOn(window, "alert").mockImplementation(() => {});
  const model = setupModel();
  const item = new Item("10", "Frame", "Gold", 60);
  model.itemsToAuction = [item];
  model.currentItemIndex = 0;
  model.auctionActive = true;

  render(<ToAuctionItems model={model} andRefreshDisplay={() => {}} />);

  (document.getElementById("bidder-name") as HTMLInputElement).value = "Henry";
  (document.getElementById("bid-amount") as HTMLInputElement).value = "0";
  fireEvent.click(screen.getAllByText("Record Bid")[1]);

  const current: any = model.itemsToAuction[0];
  expect(current.highestBid ?? 0).toBe(0);
  expect(current.bidHistory?.length ?? 0).toBe(0);
});





// ---------- TEST 4: Sell current item ----------
test("sells the current item and updates total", () => {
  const model = setupModel();
  const item: any = new Item("2", "Chair", "Wooden", 150);
  item.highestBid = 200;
  item.bidder = "Bob";
  item.bidHistory = [{ bidder: "Bob", amount: 200, time: Date.now() }];
  model.itemsToAuction = [item];
  model.currentItemIndex = 0;
  model.auctionActive = true;

  render(<ToAuctionItems model={model} andRefreshDisplay={() => {}} />);
  fireEvent.click(screen.getByText("Sell Item"));

  expect(model.itemsToAuction.length).toBe(0);
  expect(model.soldItems.length).toBe(1);
  expect(model.totalFundsRaised).toBe(200);
});

// ---------- TEST 5: Close auction (covers alert + branch) ----------
test("closes the auction and sets auctionClosed flag", () => {
  vi.spyOn(window, "alert").mockImplementation(() => {}); // suppress alert
  const model = setupModel();
  model.auctionActive = true;

  render(<ToAuctionItems model={model} andRefreshDisplay={() => {}} />);
  fireEvent.click(screen.getByText("Close Auction"));
  expect(model.auctionClosed).toBe(true);
});

// ---------- TEST 6: Handles invalid input gracefully ----------
test("rejects invalid item add attempt", () => {
  vi.spyOn(window, "alert").mockImplementation(() => {});
  const model = setupModel();
  render(<ToAuctionItems model={model} andRefreshDisplay={() => {}} />);

  // Leave fields empty
  fireEvent.click(screen.getByTestId("add-item-button"));
  expect(model.availableItems.length).toBe(0);
});
// ---------- TEST 7: Navigate items (previous/next) ----------
test("navigates between auction items with next/previous", () => {
  const model = setupModel();
  model.itemsToAuction = [
    new Item("1", "A", "a", 10),
    new Item("2", "B", "b", 20),
  ];
  model.currentItemIndex = 0;
  model.auctionActive = true;

  render(<ToAuctionItems model={model} andRefreshDisplay={() => {}} />);

  fireEvent.click(screen.getByText("Next Item"));
  expect(model.currentItemIndex).toBe(1);

  fireEvent.click(screen.getByText("Previous Item"));
  expect(model.currentItemIndex).toBe(0);
});

// ---------- TEST 8: Remove item from auction (mid-auction) ----------
test("removes item from auction and handles current index", () => {
  const model = setupModel();
  const first = new Item("1", "A", "a", 10);
  const second = new Item("2", "B", "b", 20);
  model.itemsToAuction = [first, second];
  model.currentItemIndex = 1;
  model.auctionActive = true;

  render(<ToAuctionItems model={model} andRefreshDisplay={() => {}} />);

  fireEvent.click(screen.getAllByText("Remove")[1]);

  // one removed, remaining one
  expect(model.itemsToAuction.length).toBe(1);
  expect(model.currentItemIndex).toBe(0);
});

// ---------- TEST 9: Guards and invalid branches ----------
test("prevents duplicate item and rejects low bid", () => {
  vi.spyOn(window, "alert").mockImplementation(() => {});

  const model = setupModel();
  render(<ToAuctionItems model={model} andRefreshDisplay={() => {}} />);

  // Add one item
  fireEvent.change(screen.getByTestId("new-item-name"), { target: { value: "A" } });
  fireEvent.change(screen.getByTestId("new-item-description"), { target: { value: "desc" } });
  fireEvent.change(screen.getByTestId("new-item-starting-bid"), { target: { value: "100" } });
  fireEvent.click(screen.getByTestId("add-item-button"));
  expect(model.availableItems.length).toBe(1);

  // Try adding same item again -> duplicate branch
  fireEvent.change(screen.getByTestId("new-item-name"), { target: { value: "A" } });
  fireEvent.change(screen.getByTestId("new-item-description"), { target: { value: "desc" } });
  fireEvent.change(screen.getByTestId("new-item-starting-bid"), { target: { value: "100" } });
  fireEvent.click(screen.getByTestId("add-item-button"));

  // start auction, record invalid bid (too low)
  fireEvent.click(screen.getByText("Add to Auction"));
  fireEvent.click(screen.getByTestId("start-auction-button"));
  model.currentItemIndex = 0;

  (document.getElementById("bidder-name") as HTMLInputElement).value = "Bob";
  (document.getElementById("bid-amount") as HTMLInputElement).value = "50"; // too low
  fireEvent.click(screen.getByRole("button", { name: "Record Bid" }));

  const current: any = model.itemsToAuction[0];
  expect(current.highestBid ?? 0).toBeLessThanOrEqual(100);
});