export class Model {
  availableItems: Item[];
  itemsToAuction: Item[];
  soldItems: { name: string; price: number; bidder: string }[];
  totalFundsRaised: number;

  auctionActive: boolean;
  auctionClosed: boolean;
  currentItemIndex: number | null;

  constructor() {
    // Items that exist but are NOT yet in the auction
    this.availableItems = [
      new Item('1', "Antique Vase"),
      new Item('2', "Vintage Watch"),
      new Item('3', "Painting by Famous Artist"),
    ];

    // Items currently being auctioned
    this.itemsToAuction = [];

    // Sold items and total raised
    this.soldItems = [];
    this.totalFundsRaised = 0;

    // Auction status
    this.auctionActive = false;
    this.auctionClosed = false;
    this.currentItemIndex = null;
  }

  // --- Simple data accessors ---
  getCurrentItem(): Item | null {
    if (this.currentItemIndex === null) return null;
    return this.itemsToAuction[this.currentItemIndex] || null;
  }

  setCurrentItemIndex(index: number) {
    this.currentItemIndex = index;
  }

  markAuctionClosed() {
    this.auctionActive = false;
    this.auctionClosed = true;
  }

  getSoldItems() {
    return this.soldItems;
  }

  getTotalFunds() {
    return this.totalFundsRaised;
  }
}

export class Item {
  id: string;
  name: string;
  description: string;
  price: number;
  bidder: string;
  highestBid: number;

  constructor(id: string, name: string, description: string = "", price: number = 0) {
    this.id = id;
    this.name = name;
    this.description = description;
    this.price = price;
    this.bidder = "";
    this.highestBid = 0;
  }
}
