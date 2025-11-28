import React from "react";
import { Item } from "../model";

function ToAuctionItems({ model, andRefreshDisplay }: { model: any; andRefreshDisplay: () => void }) {
  const [availableItems, setAvailableItems] = React.useState<Item[]>(model.availableItems ?? []);
  const [auctionItems, setAuctionItems] = React.useState<Item[]>(model.itemsToAuction ?? []);
  const [selectedItemId, setSelectedItemId] = React.useState<string | null>(null);

  type Bid = { bidder: string; amount: number; time: number };


  // ADD NEW ITEM to available list
  function addItem() {
    if (model.auctionActive || model.auctionClosed) {
      alert("You cannot create new items after the auction has started.");
      return;
    }
    const inputElement = document.getElementById("new-item-name") as HTMLInputElement;
    const descElement = document.getElementById("new-item-desc") as HTMLInputElement;
    const priceInput = document.getElementById("new-item-price") as HTMLInputElement;

    const name = inputElement.value.trim();
    const description = descElement.value.trim();
    const price = Number(priceInput.value);

    if (!name || !description || !Number.isFinite(price) || price < 0) {
      alert("Please fill out all fields correctly.");
      return;
    }
  

    // Check for duplicates across both available + auction lists
    const duplicate =
      [...model.availableItems, ...model.itemsToAuction].some(
        (item: Item) => item.name.trim().toLowerCase() === name.toLowerCase()
      );

    if (duplicate) {
      alert("Duplicate item! An item with this name already exists.");
      return;
    }

    // Add new item to the available list only
    const newItem = new Item(Date.now().toString(), name, description, price);
    model.availableItems.push(newItem);

    setAvailableItems([...model.availableItems]);
    andRefreshDisplay();

    // clear inputs
    inputElement.value = "";
    descElement.value = "";
    priceInput.value = "";
  }
  // NEXT ITEM
  function nextItem() {
    if (!model.auctionActive) return;
    if (model.itemsToAuction.length === 0) return;
    if (model.currentItemIndex === null) {
      model.currentItemIndex = 0;
    } else if (model.currentItemIndex < model.itemsToAuction.length - 1) {
      model.currentItemIndex += 1;
    }
    setAuctionItems([...model.itemsToAuction]);
    andRefreshDisplay();
  }

  // PREVIOUS ITEM
  function previousItem() {
    if (!model.auctionActive) return;
    if (model.itemsToAuction.length === 0) return;
    if (model.currentItemIndex === null) {
      model.currentItemIndex = 0;
    } else if (model.currentItemIndex > 0) {
      model.currentItemIndex -= 1;
    }
    setAuctionItems([...model.itemsToAuction]);
    andRefreshDisplay();
  }
  // MOVE available item into auction
  // MOVE available item into auction (no auto-selection)
  // MOVE available item into auction (handles duplicates + first-item auto-select)
  function addItemToAuction(itemId: string) {
    // Block adding after auction closed
    if (model.auctionClosed) {
      alert("Cannot add items after the auction is closed.");
      return;
    }

    // Find and remove from available list
    const idx = model.availableItems.findIndex((i: Item) => i.id === itemId);
    if (idx === -1) return;
    const item = model.availableItems.splice(idx, 1)[0];

    // Prevent duplicates by ID or name (case-insensitive)
    const dupe = model.itemsToAuction.some(
      (i: Item) =>
        i.id === item.id ||
        i.name.trim().toLowerCase() === item.name.trim().toLowerCase()
    );
    if (dupe) {
      alert("This item is already in the auction list.");
      return;
    }

    // Add item to the auction list
    model.itemsToAuction.push(item);

    // If auction is active but no current item exists yet, set this as current
    if (
      model.auctionActive &&
      (model.currentItemIndex === null ||
        model.currentItemIndex < 0 ||
        model.currentItemIndex >= model.itemsToAuction.length - 1)
    ) {
      model.currentItemIndex = model.itemsToAuction.length - 1;
    }

    // Update UI
    setAvailableItems([...model.availableItems]);
    setAuctionItems([...model.itemsToAuction]);
    andRefreshDisplay();
  }


  // MOVE item back to available list (now works even after auction starts)
  // MOVE item back to available list (works before & during auction)
  function removeItemFromAuction(itemId: string) {
    // Prevent removing after auction is closed
    if (model.auctionClosed) {
      alert("Auction is closed — items cannot be removed.");
      return;
    }

    const idx = model.itemsToAuction.findIndex((i: Item) => i.id === itemId);
    if (idx === -1) return;

    const wasCurrent = model.currentItemIndex === idx;

    // Remove from auction list
    const [removed] = model.itemsToAuction.splice(idx, 1);
    model.availableItems.push(removed);

    // --- Handle auction behavior ---
    if (model.itemsToAuction.length === 0) {
      // If no items left, end auction
      model.auctionActive = false;
      model.currentItemIndex = null;
    } else if (wasCurrent) {
      // If we removed the current item, select next or previous
      if (idx >= model.itemsToAuction.length) {
        model.currentItemIndex = model.itemsToAuction.length - 1;
      } else {
        model.currentItemIndex = idx;
      }
    } else if (
      model.currentItemIndex !== null &&
      idx < model.currentItemIndex
    ) {
      // If removed something before current, shift index back by 1
      model.currentItemIndex -= 1;
    }

    // Update displayed lists
    setAvailableItems([...model.availableItems]);
    setAuctionItems([...model.itemsToAuction]);
    andRefreshDisplay();
  }



  function getCurrentItem() {
    if (model.currentItemIndex === null) return null;
    return model.itemsToAuction[model.currentItemIndex];
  }

  // START auction
  // START auction (can start even if list is empty)
  function startAuction() {
    model.auctionClosed = false;
    model.auctionActive = true;

    // If there’s no current item yet but there are items in the auction list, select the first one
    if (model.currentItemIndex == null && model.itemsToAuction.length > 0) {
      model.currentItemIndex = 0;
    }

    setAuctionItems([...model.itemsToAuction]);
    andRefreshDisplay();
    alert("Auction started!");
  }
  // Ensure that the given item has a bidHistory array
  function ensureBidHistory(item: any) {
    if (!item.bidHistory) {
      item.bidHistory = [];
    }
    return item.bidHistory;
  }

  // RECORD BID (must exceed starting price AND current highest)
  function recordBid(bidder: string, bidAmount: number) {
    // --- Record valid bid (includes full bid history) ---
    // --- Check auction status ---
    if (!model.auctionActive) {
      alert("Auction not active.");
      return;
    }

    // --- Get current item being auctioned ---
    const currentItem = getCurrentItem();
    if (!currentItem) {
      alert("No active item.");
      return;
    }

    // --- Validate input ---
    if (!bidder || isNaN(bidAmount) || bidAmount <= 0) {
      alert("Invalid bid.");
      return;
    }

    // --- Ensure bid history array exists ---
    if (!(currentItem as any).bidHistory) {
      (currentItem as any).bidHistory = [];
    }

    // --- Validate bid amount ---
    const startingPrice = Number(currentItem.price) || 0;
    const highest = Number((currentItem as any).highestBid) || 0;
    const minRequired = Math.max(startingPrice, highest);

    if (bidAmount <= minRequired) {
      const highestMsg = highest > 0 ? ` and current highest ($${highest})` : "";
      alert(
        `Bid must be greater than the starting price ($${startingPrice})${highestMsg}.`
      );
      return;
    }

    // --- Record valid bid (includes full bid history) ---
    const history = (currentItem as any).bidHistory as {
      bidder: string;
      amount: number;
      time: number;
    }[];
    history.push({ bidder, amount: bidAmount, time: Date.now() });

    // --- Record valid bid (includes full bid history) ---
    (currentItem as any).highestBid = bidAmount;
    (currentItem as any).bidder = bidder;


    // --- Refresh UI ---
    setAuctionItems([...model.itemsToAuction]);
    andRefreshDisplay();
  }


  // SELECT ITEM for bidding
  function selectItemForAuction(itemId: string) {
    if (!model.auctionActive) return;
    const idx = model.itemsToAuction.findIndex((i: Item) => i.id === itemId);
    if (idx === -1) return;
    model.currentItemIndex = idx;
    setAuctionItems([...model.itemsToAuction]);
    andRefreshDisplay();
  }

  // SELL CURRENT ITEM
  function sellCurrentItem() {
    const currentItem = getCurrentItem();
    if (!currentItem) return alert("No current item.");
    if (currentItem.highestBid <= 0) return alert("No bids yet.");

    model.soldItems.push({
      name: currentItem.name,
      price: currentItem.highestBid,
      bidder: currentItem.bidder,
    });
    model.totalFundsRaised += currentItem.highestBid;

    model.itemsToAuction = model.itemsToAuction.filter((i: Item) => i.id !== currentItem.id);

    if (model.itemsToAuction.length > 0) model.currentItemIndex = 0;
    else {
      model.auctionActive = false;
      model.currentItemIndex = null;
    }

    setAuctionItems([...model.itemsToAuction]);
    andRefreshDisplay();
  }

  // CLOSE auction
  function closeAuction() {
    if (model.auctionClosed) return alert("Auction already closed.");
    model.markAuctionClosed();
    andRefreshDisplay();
    alert(`Auction closed! Total raised: $${(model.totalFundsRaised ?? 0).toFixed(2)}`);
  }

  // --------------------------------------------------
  // UI SECTION
  // --------------------------------------------------

  return (
    <div>
       <h1 style={{ textAlign: "center", marginBottom: "50px" }}>BidMaster</h1>

      <h2>Available Items</h2>
      
      {/* Available Items */}
      <ul>
        {(availableItems ?? []).map((item: Item) => (
          <li key={item.id} style={{ marginBottom: "12px" }}>
            <div><strong>{item.name}</strong> — (${item.price})</div>
            <div style={{ fontStyle: "italic", fontSize: "0.85rem", color: "#555" }}>
              {item.description}
            </div>
            <button onClick={() => addItemToAuction(item.id)} disabled={model.auctionClosed}>
              Add to Auction
            </button>
          </li>
        ))}
      </ul>


      <h2 style={{ marginTop: "25px" }}>Items to Auction ({auctionItems?.length ?? 0})</h2>

      {/* Add Item */}
      <div>
        <b>Name:</b><input data-testid="new-item-name" id="new-item-name" placeholder="Item name" /> <br />
        <b>Description:</b><input data-testid="new-item-description" id="new-item-desc" placeholder="Item description" /> <br />
        <b>Starting Price:</b> <input data-testid="new-item-starting-bid" id="new-item-price" placeholder="Price" type="number" />
     <button data-testid="add-item-button" onClick={addItem} disabled={model.auctionActive || model.auctionClosed}>
  Add New Item
</button>
      </div>

      {/* Start Auction */}
      <div style={{ marginTop: "15px" }}>
        <button data-testid="start-auction-button" onClick={startAuction}>
          Start Auction
        </button>

      </div>

      {/* Record Bid */}
      <div style={{ marginTop: "20px" }}>
        <h3>Record Bid</h3>
        <b>Bidder:</b> <input id="bidder-name" placeholder="Bidder name" /> <br />
        <b>Bid Amount ($):</b> <input id="bid-amount" type="number" placeholder="Bid amount" /> <br />
        <button
          type="button" // prevents automatic form submission
          onClick={(e) => {
            e.preventDefault(); // stops the browser from re-triggering submit
            const name = (document.getElementById("bidder-name") as HTMLInputElement).value.trim();
            const amount = parseFloat((document.getElementById("bid-amount") as HTMLInputElement).value);
            recordBid(name, amount);
          }}
          disabled={!model.auctionActive}
        >
          Record Bid
        </button>

      </div>

     {/* Current Item */}
      <div style={{ marginTop: "25px" }}>
        <h3>Current Item</h3>
        {getCurrentItem() ? (
          <>
            <p>
              <b>Name:</b> {getCurrentItem()?.name} <br />
              <b>Description:</b> {getCurrentItem()?.description} <br />
              <b>Price:</b> ${getCurrentItem()?.price} <br />
              <b>Highest Bid:</b>{" "}
              {getCurrentItem()?.highestBid > 0
                ? `$${getCurrentItem()?.highestBid} (${getCurrentItem()?.bidder})`
                : "No bids yet"}
            </p>
            <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
              <button 
                onClick={previousItem} 
                disabled={!model.auctionActive || model.currentItemIndex === 0}
              >
                Previous Item
              </button>
              <button onClick={sellCurrentItem}>Sell Item</button>
              <button 
                onClick={nextItem} 
                disabled={!model.auctionActive || model.currentItemIndex === model.itemsToAuction.length - 1}
              >
                Next Item
              </button>
            </div>
          </>
        ) : (
          <p>No active item yet.</p>
        )}
      </div>

      {/* Bid History Section */}
      {getCurrentItem() && (getCurrentItem() as any).bidHistory?.length > 0 && (
        <div
          style={{
            marginTop: "20px",
            padding: "10px",
            border: "1px solid #ccc",
            borderRadius: "6px",
            backgroundColor: "#fafafa",
            maxWidth: "350px",
          }}
        >
          <h3>Bid History</h3>
          <ul style={{ listStyle: "none", paddingLeft: 0, margin: 0 }}>
            {((getCurrentItem() as any).bidHistory ?? [])
              .slice()
              .sort((a: any, b: any) => b.amount - a.amount) // Sort by price, highest first
              .map((bid: any, idx: number) => (
                <li key={idx} style={{ marginBottom: "6px" }}>
                  <b>{bid.bidder}</b> bid ${bid.amount}
                </li>
              ))}
          </ul>
        </div>
      )}

      {/* Close Auction */}
      <div style={{ marginTop: "15px" }}>
        <button onClick={closeAuction} disabled={model.auctionClosed}>
          Close Auction
        </button>
      </div>

      {/* Auction Item List */}
      <ul style={{ marginTop: "20px" }}>
        {(auctionItems ?? []).map((item: Item, index: number) => {
          const isCurrent = model.currentItemIndex === index;
          const isSelected = selectedItemId === item.id;
          const highest = (item as any).highestBid ?? 0;
          const highestBidder = (item as any).bidder ?? "";

          return (
            <li
              key={item.id}
              onClick={() => {
                setSelectedItemId(item.id);
                if (model.auctionActive) selectItemForAuction(item.id);
              }}
              style={{
                cursor: "pointer",
                fontWeight: isCurrent ? "bold" : "normal",
                color: isCurrent ? "red" : "black",
                border: isSelected ? "1px solid #888" : "1px solid transparent",
                padding: "2px 6px",
                borderRadius: 6,
              }}
            >
              {item.name} — (${item.price})
              {highest > 0 && (
                <span style={{ color: "green" }}>
                  {" "} | Highest: ${highest} ({highestBidder})
                </span>
              )}
              {!model.auctionClosed && (
                <button
                  style={{ marginLeft: "10px" }}
                  onClick={(e) => {
                    e.stopPropagation(); // prevents item select
                    removeItemFromAuction(item.id);
                  }}
                >
                  Remove
                </button>
              )}

            </li>
          );
        })}
      </ul>

      {/* Sold Items */}
      <div style={{ marginTop: "30px" }}>
        <h3>Sold Items ({model.soldItems?.length ?? 0})</h3>
        <ul>
          {(model.soldItems ?? []).map(
            (s: { name: string; bidder: string; price: number }, idx: number) => (
              <li key={idx}>
                {s.name} — Sold to {s.bidder} for ${s.price}
              </li>
            )
          )}
        </ul>
        <p>
          <b>Total Raised:</b> ${(model.totalFundsRaised ?? 0).toFixed(2)}
        </p>
      </div>
    </div>
  );
  
}

export { ToAuctionItems };
