import { useState, useEffect } from "react";
import {
  Trash2,
  Copy,
  Download,
  Save,
  Plus,
  Minus,
  Search,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  BookOpen,
  CheckSquare,
  Square,
} from "lucide-react";
import { Button } from "../components/ui";
import { PLACEHOLDER_RECIPES } from "../features/browse/placeholderRecipes";

interface ShoppingItem {
  id: string | number;
  name: string;
  quantity: number;
  unit: string;
  price: number;
  checked: boolean;
}

interface SavedList {
  id: string;
  name: string;
  items: ShoppingItem[];
}

export function ShoppingListPage() {
  // 1. Core shopping list state (persisted to localStorage)
  const [items, setItems] = useState<ShoppingItem[]>(() => {
    const saved = localStorage.getItem("shopping_list_items");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse shopping list items:", e);
      }
    }
    return [
      {
        id: 1,
        name: "Puff pastry sheet",
        quantity: 1,
        unit: "whole",
        price: 150,
        checked: false,
      },
      {
        id: 2,
        name: "Granulated sugar",
        quantity: 1,
        unit: "cup",
        price: 50,
        checked: false,
      },
      {
        id: 3,
        name: "Heavy cream",
        quantity: 0.75,
        unit: "cup",
        price: 120,
        checked: false,
      },
      {
        id: 4,
        name: "Unsalted butter",
        quantity: 6,
        unit: "tbsp",
        price: 180,
        checked: false,
      },
    ];
  });

  // 2. Saved lists state (persisted to localStorage)
  const [savedLists, setSavedLists] = useState<SavedList[]>(() => {
    const saved = localStorage.getItem("saved_shopping_lists");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved shopping lists:", e);
      }
    }
    return [];
  });

  // 3. UI states
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showConfirmClear, setShowConfirmClear] = useState(false);
  const [expandedRecipeId, setExpandedRecipeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // 4. Custom item inputs
  const [customName, setCustomName] = useState("");
  const [customQty, setCustomQty] = useState<number>(1);
  const [customUnit, setCustomUnit] = useState("pcs");
  const [customPrice, setCustomPrice] = useState<number>(100);

  // 5. Save list form inputs
  const [listName, setListName] = useState("");
  const [recipePage, setRecipePage] = useState(1);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem("shopping_list_items", JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem("saved_shopping_lists", JSON.stringify(savedLists));
  }, [savedLists]);

  // Toast handler helper
  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  // Helper to generate dynamic deterministic mock prices for recipe imports
  const getMockPrice = (name: string): number => {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const base = 40 + (Math.abs(hash) % 210); // Price ranges between 40 and 250 Ksh
    return Math.round(base / 5) * 5; // Round to nearest 5 Ksh
  };

  // Shopping List logic
  const toggleChecked = (id: string | number) => {
    setItems(
      items.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item,
      ),
    );
  };

  const updateQty = (id: string | number, newQty: number) => {
    const sanitizedQty = Math.max(0, parseFloat(newQty.toFixed(2)) || 0);
    setItems(
      items.map((item) =>
        item.id === id ? { ...item, quantity: sanitizedQty } : item,
      ),
    );
  };

  const incrementQty = (id: string | number) => {
    setItems(
      items.map((item) =>
        item.id === id
          ? { ...item, quantity: parseFloat((item.quantity + 1).toFixed(2)) }
          : item,
      ),
    );
  };

  const decrementQty = (id: string | number) => {
    setItems(
      items.map((item) => {
        if (item.id === id) {
          const nextQty = Math.max(0, item.quantity - 1);
          return { ...item, quantity: parseFloat(nextQty.toFixed(2)) };
        }
        return item;
      }),
    );
  };

  const removeItem = (id: string | number) => {
    setItems(items.filter((item) => item.id !== id));
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;

    const newItem: ShoppingItem = {
      id: `custom-item-${Date.now()}`,
      name: customName.trim(),
      quantity: Math.max(0.01, customQty),
      unit: customUnit.trim() || "pcs",
      price: Math.max(0, customPrice),
      checked: false,
    };

    setItems([...items, newItem]);
    setCustomName("");
    setCustomQty(1);
    setCustomUnit("pcs");
    setCustomPrice(100);
    triggerToast(`Added ${newItem.name} to the list!`);
  };

  // List actions
  const handleClearList = () => {
    setItems([]);
    setShowConfirmClear(false);
    triggerToast("Shopping list cleared.");
  };

  const listAsText = () => {
    const text = items
      .map(
        (item) =>
          `${item.checked ? "[x]" : "[ ]"} ${item.name} (${item.quantity} ${item.unit}) - Price: ${item.price} Ksh - Total: ${Math.round(item.quantity * item.price)} Ksh`,
      )
      .join("\n");

    return `My Shopping List\n----------------\n${text}\n----------------\nTotal Estimated Cost: ${Math.round(totalCost)} Ksh`;
  };

  const handleCopyList = async () => {
    if (items.length === 0) {
      triggerToast("List is empty. Add items first!");
      return;
    }

    const fullText = listAsText();

    try {
      await navigator.clipboard.writeText(fullText);
      triggerToast("Shopping list copied to clipboard!");
    } catch {
      triggerToast("Failed to copy list.");
    }
  };

  const handleDownloadList = () => {
    if (items.length === 0) {
      triggerToast("List is empty. Add items first!");
      return;
    }

    const fullText = listAsText();

    const blob = new Blob([fullText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `shopping-list-${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    triggerToast("Shopping list downloaded successfully!");
  };

  // Saved list actions
  const handleSaveCurrentList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!listName.trim()) {
      triggerToast("Please enter a list name.");
      return;
    }
    if (items.length === 0) {
      triggerToast("Your list is empty. Add items to save.");
      return;
    }

    const newList: SavedList = {
      id: `saved-list-${Date.now()}`,
      name: listName.trim(),
      items: [...items],
    };

    setSavedLists([newList, ...savedLists]);
    setListName("");
    triggerToast(`List "${newList.name}" saved successfully!`);
  };

  const handleLoadSavedList = (list: SavedList) => {
    setItems(list.items);
    triggerToast(`Loaded shopping list "${list.name}"!`);
  };

  const handleDeleteSavedList = (id: string) => {
    setSavedLists(savedLists.filter((list) => list.id !== id));
    triggerToast("Saved list deleted.");
  };

  const importRecipeIngredients = (
    recipeTitle: string,
    recipeIngredients: { name: string; quantity?: number; unit?: string }[],
  ) => {
    const newItems: ShoppingItem[] = [...items];

    recipeIngredients.forEach((ing) => {
      const match = newItems.findIndex(
        (item) =>
          item.name.trim().toLowerCase() === ing.name.trim().toLowerCase(),
      );

      if (match >= 0) {
        const { quantity } = newItems[match];
        newItems[match] = {
          ...newItems[match],
          quantity: parseFloat((quantity + (ing.quantity || 1)).toFixed(2)),
        };
      } else {
        newItems.push({
          id: `imported-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          name: ing.name,
          quantity: ing.quantity || 1,
          unit: ing.unit || "whole",
          price: getMockPrice(ing.name),
          checked: false,
        });
      }
    });

    setItems(newItems);
    triggerToast(`Added ingredients from "${recipeTitle}" to list.`);
  };

  // Standard recipes
  const allRecipes = PLACEHOLDER_RECIPES.map((r) => ({
    ...r,
    isCustom: false,
  }));

  const filteredRecipes = allRecipes.filter((r) =>
    r.title.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const totalPages = Math.ceil(filteredRecipes.length / 5);
  const paginatedRecipes = filteredRecipes.slice(
    (recipePage - 1) * 5,
    recipePage * 5,
  );

  const totalCost = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const checkedItems = items.filter((item) => item.checked).length;

  const rowGrid =
    "grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)_7.5rem_4.5rem_5rem_auto]";
  const iconButton =
    "cursor-pointer rounded-full p-1.5 text-subtle transition-colors focus-visible:outline-2 focus-visible:outline-caramel";
  const stepButton =
    "flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-caramel";
  const fieldLabel =
    "mb-1 block text-[10px] font-medium uppercase tracking-[0.2em] text-subtle";

  return (
    <main className="page font-sans text-ink">
      {/* Toast Notification (live region stays mounted so it is announced) */}
      <div role="status" className="fixed right-4 top-6 z-50 max-w-[calc(100vw-2rem)]">
        {toastMsg && (
          <div className="flex items-center gap-2 rounded-2xl bg-ink px-4 py-3 text-canvas shadow-lg">
            <CheckSquare size={18} className="shrink-0 text-caramel" />
            <span className="text-sm font-semibold">{toastMsg}</span>
          </div>
        )}
      </div>

      <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end md:mb-14">
        <div>
          <span className="eyebrow">Kitchen planner</span>
          <h1 className="page-title">Shopping List</h1>
          <p className="mt-3 text-sm text-muted">
            Organize your kitchen ingredients and plan your grocery shopping
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={<Copy size={14} />}
              onClick={handleCopyList}
              title="Copy checklist text to clipboard"
            >
              Copy List
            </Button>
            <Button
              variant="outline"
              size="sm"
              icon={<Download size={14} />}
              onClick={handleDownloadList}
              title="Download list as text file"
            >
              Download
            </Button>

            {showConfirmClear ? (
              <div className="flex items-center gap-1">
                <span className="px-2 text-xs font-bold text-red-600 dark:text-red-400">
                  Are you sure?
                </span>
                <Button variant="outline" size="sm" onClick={handleClearList}>
                  Yes
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowConfirmClear(false)}>
                  No
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                icon={<Trash2 size={14} />}
                onClick={() => setShowConfirmClear(true)}
                title="Clear all ingredients"
              >
                Clear List
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Checklist Column */}
        <div className="min-w-0 space-y-8 lg:col-span-8">
          {items.length === 0 ? (
            <div className="py-8 text-center">
              <ClipboardList size={48} className="mx-auto mb-4 text-subtle" />
              <h2 className="mb-2 font-display text-2xl font-bold">
                Your Shopping List is Empty
              </h2>
              <p className="mx-auto max-w-md text-sm text-muted">
                Add custom ingredients using the form or import ingredients from
                existing recipes.
              </p>
            </div>
          ) : (
            <div>
              <div
                aria-hidden="true"
                className={`${rowGrid} !hidden border-b border-line pb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-subtle sm:!grid`}
              >
                <span className="w-8" />
                <span>Item</span>
                <span className="text-center">Quantity</span>
                <span className="text-right">Price</span>
                <span className="text-right">Amount</span>
                <span className="w-7" />
              </div>
              <ul className="divide-y divide-line">
                {items.map((item) => (
                  <li key={item.id} className={`${rowGrid} py-4`}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.checked}
                      aria-label={item.name}
                      onClick={() => toggleChecked(item.id)}
                      className={`${iconButton} col-start-1 row-start-1 w-8 hover:text-caramel`}
                    >
                      {item.checked ? (
                        <CheckSquare size={20} className="text-caramel" />
                      ) : (
                        <Square size={20} />
                      )}
                    </button>

                    <div className="col-start-2 row-start-1 min-w-0">
                      <h3
                        className={`break-words text-sm font-semibold ${item.checked ? "text-subtle line-through" : ""}`}
                      >
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-subtle">
                        Unit: {item.unit}
                        <span className="sm:hidden"> · {item.price} Ksh each</span>
                      </p>
                    </div>

                    <div className="col-start-2 row-start-2 inline-flex items-center justify-self-start rounded-full bg-surface p-1 sm:col-start-3 sm:row-start-1 sm:justify-self-center">
                      <button
                        type="button"
                        onClick={() => decrementQty(item.id)}
                        className={stepButton}
                        aria-label={`Decrease ${item.name} quantity`}
                      >
                        <Minus size={12} />
                      </button>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        aria-label={`${item.name} quantity`}
                        value={item.quantity}
                        onChange={(e) => updateQty(item.id, parseFloat(e.target.value) || 0)}
                        className="w-12 rounded-md bg-transparent px-1 text-center text-xs font-bold tabular-nums focus-visible:outline-2 focus-visible:outline-caramel [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() => incrementQty(item.id)}
                        className={stepButton}
                        aria-label={`Increase ${item.name} quantity`}
                      >
                        <Plus size={12} />
                      </button>
                    </div>

                    <span className="hidden text-right text-xs tabular-nums text-muted sm:col-start-4 sm:row-start-1 sm:block">
                      {item.price} Ksh
                    </span>
                    <span
                      className={`col-start-3 row-start-2 text-right text-xs font-bold tabular-nums sm:col-start-5 sm:row-start-1 ${item.checked ? "text-subtle" : ""}`}
                    >
                      {Math.round(item.price * item.quantity)} Ksh
                    </span>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className={`${iconButton} col-start-3 row-start-1 justify-self-end hover:text-red-500 sm:col-start-6`}
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={handleAddCustomItem} className="card">
            <h2 className="mb-4 font-display text-lg font-bold">Add custom item</h2>
            <div className="grid grid-cols-2 items-end gap-3 sm:grid-cols-12">
              <label className="col-span-2 sm:col-span-4">
                <span className={fieldLabel}>Item name</span>
                <input
                  type="text"
                  placeholder="e.g. Fresh milk"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="field"
                />
              </label>
              <label className="min-w-0 sm:col-span-2">
                <span className={fieldLabel}>Qty</span>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  value={customQty}
                  onChange={(e) => setCustomQty(parseFloat(e.target.value) || 0)}
                  className="field"
                />
              </label>
              <label className="min-w-0 sm:col-span-2">
                <span className={fieldLabel}>Unit</span>
                <input
                  type="text"
                  placeholder="pcs"
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value)}
                  className="field"
                />
              </label>
              <label className="min-w-0 sm:col-span-2">
                <span className={fieldLabel}>Price (Ksh)</span>
                <input
                  type="number"
                  min="0"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(parseInt(e.target.value) || 0)}
                  className="field"
                />
              </label>
              <Button
                type="submit"
                variant="primary"
                icon={<Plus size={14} />}
                disabled={!customName.trim()}
                className="!px-3 py-3 sm:col-span-2"
              >
                Add
              </Button>
            </div>
          </form>
        </div>

        {/* Sidebar Column */}
        <div className="min-w-0 space-y-6 lg:col-span-4">
          {items.length > 0 && (
            <>
              <div className="card">
                <h2 className="mb-4 font-display text-lg font-bold">Shopping Summary</h2>
                <dl className="space-y-3 text-sm">
                  {[
                    ["Total items", items.length],
                    ["Checked off", `${checkedItems} / ${items.length}`],
                    ["Pending items", items.length - checkedItems],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between">
                      <dt className="text-muted">{label}</dt>
                      <dd className="font-bold tabular-nums">{value}</dd>
                    </div>
                  ))}
                  <div className="flex items-baseline justify-between pt-3">
                    <dt className="font-semibold text-muted">Estimated cost</dt>
                    <dd className="font-display text-2xl font-bold tabular-nums text-caramel">
                      {Math.round(totalCost)} <span className="text-sm">Ksh</span>
                    </dd>
                  </div>
                </dl>
              </div>

              <form onSubmit={handleSaveCurrentList} className="card">
                <div className="mb-2 flex items-center gap-2">
                  <Save size={16} className="text-caramel" />
                  <h2 className="font-display text-lg font-bold">Save Current List</h2>
                </div>
                <p className="mb-4 text-xs text-subtle">
                  Save your active shopping list items to this browser.
                </p>
                <label>
                  <span className={fieldLabel}>List name</span>
                  <input
                    type="text"
                    placeholder="e.g. Weekly Groceries"
                    value={listName}
                    onChange={(e) => setListName(e.target.value)}
                    className="field"
                  />
                </label>
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  disabled={!listName.trim()}
                  className="mt-3"
                >
                  Save List
                </Button>
              </form>
            </>
          )}

          {savedLists.length > 0 && (
            <div className="card">
              <div className="mb-4 flex items-center gap-2">
                <ClipboardList size={18} className="text-caramel" />
                <h2 className="font-display text-lg font-bold">Saved Lists</h2>
              </div>
              <ul className="max-h-[300px] space-y-2 overflow-y-auto">
                {savedLists.map((list) => (
                  <li
                    key={list.id}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-surface p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-xs font-bold">{list.name}</h3>
                      <p className="mt-0.5 text-[10px] text-subtle">
                        {list.items.length} {list.items.length === 1 ? "item" : "items"}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => handleLoadSavedList(list)}>
                      Load
                    </Button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSavedList(list.id)}
                      className={`${iconButton} hover:text-red-500`}
                      aria-label={`Delete ${list.name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card">
            <div className="mb-4 flex items-center gap-2">
              <BookOpen size={18} className="text-caramel" />
              <h2 className="font-display text-lg font-bold">Browse Recipes</h2>
            </div>

            <div className="relative mb-4">
              <input
                type="search"
                aria-label="Search recipes to import"
                placeholder="Search recipes to import..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setRecipePage(1);
                }}
                className="field pl-9"
              />
              <Search
                size={14}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle"
              />
            </div>

            <div className="max-h-[300px] space-y-2 overflow-y-auto">
              {filteredRecipes.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted">No recipes found.</p>
              ) : (
                paginatedRecipes.map((recipe) => {
                  const isExpanded = expandedRecipeId === recipe.id;
                  const Chevron = isExpanded ? ChevronUp : ChevronDown;
                  return (
                    <div key={recipe.id} className="rounded-2xl bg-surface">
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedRecipeId(isExpanded ? null : recipe.id)}
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl p-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-caramel"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-bold">{recipe.title}</span>
                          <span className="mt-0.5 block text-[10px] capitalize text-subtle">
                            {recipe.dish_category.replace("_", " ")}
                          </span>
                        </span>
                        <Chevron size={14} className="shrink-0 text-subtle" />
                      </button>

                      {isExpanded && (
                        <div className="px-3 pb-3 text-[11px]">
                          {recipe.ingredients?.length ? (
                            <>
                              <ul className="mb-3 space-y-1">
                                {recipe.ingredients.map((ing, i) => (
                                  <li key={i} className="flex justify-between gap-3 text-muted">
                                    <span>{ing.name}</span>
                                    <span className="shrink-0 tabular-nums text-subtle">
                                      {ing.quantity} {ing.unit}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                              <Button
                                variant="outline"
                                size="sm"
                                fullWidth
                                onClick={() =>
                                  importRecipeIngredients(recipe.title, recipe.ingredients!)
                                }
                              >
                                Add Ingredients to List
                              </Button>
                            </>
                          ) : (
                            <p className="italic text-muted">No ingredient details available.</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {filteredRecipes.length > 5 && (
              <div className="mt-3 flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={recipePage === 1}
                  onClick={() => setRecipePage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </Button>
                <span className="text-[10px] tabular-nums text-muted">
                  Page {recipePage} of {totalPages}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={recipePage === totalPages}
                  onClick={() => setRecipePage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
