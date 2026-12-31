/* alice.archive media manager — load after script.js. */
(() => {
  "use strict";

  if (typeof photos === "undefined" || typeof edits === "undefined") {
    console.error("Load media-manager.js after script.js.");
    return;
  }

  const originalPhotos = photos.map((item, index) => ({
    ...item, id: "photo-" + index, kind: "photo"
  }));
  const originalVideos = edits.map((item, index) => ({
    ...item, id: "video-" + index, kind: "video",
    category: item.category || "Uncategorized"
  }));
  const initialItems = [...originalPhotos, ...originalVideos];
  const photoFilters = document.querySelector("#photos .filter");
  const videoFilters = document.createElement("div");
  videoFilters.className = "filter";
  videoFilters.setAttribute("aria-label", "Video categories");
  videoFilters.setAttribute("role", "group");
  document.querySelector("#motion .section-header").append(videoFilters);

  const initialCategories = [...new Set([
    ...Array.from(photoFilters.querySelectorAll("[data-filter]"), button => button.dataset.filter),
    ...initialItems.map(item => item.category)
  ])].filter(name => name && name !== "All");

  let categories = initialCategories;
  let items = initialItems;
  let database;
  let photoFilter = "All";
  let videoFilter = "All";
  let listFilter = "all";
  let listCategoryFilter = "All";
  let draggedId = null;
  let reorderBusy = false;
  const urls = new Map();

  const style = document.createElement("style");
  style.textContent = `
    .archive-manage {background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.19);border-radius:100px;padding:9px 15px;color:#f1f1f3;font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}
    .archive-manage:hover{background:rgba(255,255,255,.15)}
    .topbar .top-note{margin-left:auto;margin-right:16px}
    #photos .filter,#motion .filter{flex-wrap:wrap;max-width:100%;border-radius:22px}
    #archive-manager{width:min(850px,94vw);padding:24px;max-height:88vh;overflow:auto;background:#17171c;border-color:#ffffff1b;color:#f1f1f3}
    #archive-manager h2{font-size:clamp(1.55rem,4vw,2.1rem);letter-spacing:-.05em;margin:0}
    #archive-manager h3{font-size:1rem;letter-spacing:0;font-weight:500;margin:0 0 8px}
    .am-header,.am-row,.am-list-head{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
    .am-close{background:#ffffff0d;border:1px solid #ffffff26;border-radius:100px;width:37px;height:37px;font-size:23px;line-height:1}
    .am-note{color:#a8a8b0;font-size:14px;margin:8px 0 20px}
    .am-panel{background:#ffffff05;border:1px solid #ffffff17;border-radius:14px;padding:15px;margin:0 0 16px}
    .am-fields{display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap}
    .am-field{display:flex;flex-direction:column;gap:5px;flex:1;min-width:130px;font-size:13px;color:#b9b9c3}
    .am-field.am-file{flex:2;min-width:220px}
    #archive-manager input,#archive-manager select{background:#242429;color:#f1f1f3;border:1px solid #ffffff20;border-radius:9px;padding:9px;min-width:0;width:100%;font:inherit;font-size:14px}
    #archive-manager input[type=file]{padding:5px;font-size:12px}
    #archive-manager button.am-action{font:inherit;font-size:14px;border:1px solid #ffffff24;background:#ffffff13;border-radius:9px;padding:9px 12px}
    #archive-manager button.am-primary{background:#e3e3e7;color:#121217;border-color:transparent;font-weight:600}
    #archive-manager button:disabled{opacity:.5;cursor:wait}
    .am-status{font-size:14px;color:#c7d4ce;min-height:1.5em;margin:10px 0;overflow-wrap:anywhere}
    .am-status[data-error=true]{color:#ffb5b5}
    .am-list-head{margin-top:20px;margin-bottom:8px}
    .am-list-head select{max-width:160px}
    .am-list-filters{display:flex;flex-wrap:wrap;gap:8px}
    .am-order-actions{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
    #archive-manager .am-order-actions .am-action{padding:7px 9px}
    .am-drag-handle{cursor:grab;font-size:21px;color:#b9b9c3;padding:4px 6px;user-select:none}
    .am-entry.drag-over{border-top:2px solid #c2d8ff;background:#ffffff0d}
    .am-entry.dragging{opacity:.5}
    .am-entry select{min-width:0}
    .am-entry{display:grid;grid-template-columns:65px minmax(100px,1fr) minmax(110px,155px) auto;align-items:center;gap:10px;padding:10px 0;border-top:1px solid #ffffff12}
    .am-preview{width:65px;height:52px;object-fit:cover;border-radius:7px;background:#29292f;display:grid;place-items:center;color:#a8a8b0}
    .am-name{min-width:0;font-size:14px;overflow-wrap:anywhere;line-height:1.4}
    .am-name small{display:block;color:#aaaab2;font-size:12px}
    #archive-manager .am-remove{color:#ffb6bb;background:none}
    .am-empty{color:#a8a8b0;font-size:14px;padding:16px 0}
    @media(max-width:700px){#archive-manager{padding:15px}.topbar .top-note{display:none}.am-entry{grid-template-columns:52px minmax(0,1fr)}.am-preview{width:52px;height:46px}.am-entry select{grid-column:2;grid-row:2}.am-order-actions{grid-column:2;grid-row:3}.am-file{min-width:100%!important}}
  `;
  document.head.append(style);

  const manage = document.createElement("button");
  manage.type = "button";
  manage.className = "archive-manage";
  manage.textContent = "Manage archive";
  manage.disabled = true;
  document.querySelector(".topbar").append(manage);

  const manager = document.createElement("dialog");
  manager.id = "archive-manager";
  manager.setAttribute("aria-labelledby", "am-heading");
  manager.innerHTML = `
    <div class="am-header"><h2 id="am-heading">Manage archive</h2><button type="button" class="am-close" aria-label="Close manager">×</button></div>
    <p class="am-note">Add photos and edits, organize them into categories, and remove them from the gallery. Changes are saved in this browser on this device.</p>
    <form id="am-category-form" class="am-panel">
      <h3>Create a category</h3>
      <div class="am-fields">
        <label class="am-field">Category name<input id="am-new-category" placeholder="e.g. arirang d3" maxlength="60" required></label>
        <button class="am-action">Add category</button>
      </div>
    </form>
    <section class="am-panel" aria-labelledby="am-manage-categories-heading">
      <h3 id="am-manage-categories-heading">Manage categories</h3>
      <div class="am-fields">
        <label class="am-field">Category<select id="am-edit-category"></select></label>
        <label class="am-field">New name<input id="am-rename-category" maxlength="60" placeholder="New name"></label>
        <button type="button" id="am-rename-button" class="am-action">Rename</button>
      </div>
      <div class="am-fields" style="margin-top:12px">
        <label class="am-field">Move remaining media to<select id="am-move-destination"></select></label>
        <button type="button" id="am-delete-category" class="am-action am-remove">Remove category</button>
      </div>
      <p id="am-category-note" class="am-note" style="margin:10px 0 0"></p>
    </section>
    <form id="am-upload-form" class="am-panel">
      <h3>Add photos or videos</h3>
      <div class="am-fields">
        <label class="am-field am-file">Select files<input id="am-files" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime" multiple required></label>
        <label class="am-field">Category<select id="am-upload-category" required></select></label>
        <button class="am-action am-primary">Add files</button>
      </div>
      <p class="am-note" style="margin:9px 0 0">JPG, PNG, WebP, GIF, AVIF, MP4 or WebM recommended. Select multiple files at once.</p>
    </form>
    <section class="am-panel">
      <h3>Export a shareable website</h3>
      <p class="am-note">Choose your original alice.archive folder to download a separate public-ready copy, including the media saved in this browser.</p>
      <input id="am-export-folder" type="file" webkitdirectory multiple hidden aria-label="Select website folder">
      <button id="am-export-button" type="button" class="am-action">Export website ZIP</button>
    </section>
    <p id="am-status" class="am-status" role="status" aria-live="polite"></p>
    <div class="am-list-head"><h3>Your media</h3><div class="am-list-filters"><select id="am-list-filter" aria-label="Filter media list"><option value="all">All media</option><option value="photo">Photos</option><option value="video">Videos</option></select><select id="am-list-category" aria-label="Filter by category"></select></div></div>
    <p class="am-note" style="margin:0 0 10px">Drag the grip or use ↑ and ↓ to rearrange photos and videos. Filter by category to arrange just that collection.</p>
    <div id="am-list"></div>
  `;
  document.body.append(manager);
  const uploadCategory = manager.querySelector("#am-upload-category");
  const status = manager.querySelector("#am-status");
  const list = manager.querySelector("#am-list");
  const editCategory = manager.querySelector("#am-edit-category");
  const renameCategory = manager.querySelector("#am-rename-category");
  const renameButton = manager.querySelector("#am-rename-button");
  const moveDestination = manager.querySelector("#am-move-destination");
  const deleteCategoryButton = manager.querySelector("#am-delete-category");
  const categoryNote = manager.querySelector("#am-category-note");
  let categoryBusy = false;

  function report(message, isError = false) {
    status.textContent = message;
    status.dataset.error = String(isError);
  }

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("alice-archive-media-manager-v1", 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore("media", {keyPath: "id"});
        db.createObjectStore("settings");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error("Close other archive tabs and reload."));
    });
  }

  function read(store, key) {
    return new Promise((resolve, reject) => {
      const objectStore = database.transaction(store, "readonly").objectStore(store);
      const request = key === undefined ? objectStore.getAll() : objectStore.get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function write(stores, callback) {
    return new Promise((resolve, reject) => {
      const tx = database.transaction(stores, "readwrite");
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error("Changes could not be saved."));
      try { callback(tx); } catch (error) { tx.abort(); reject(error); }
    });
  }

  function sourceFor(item) {
    if (!item.blob) return item.file;
    if (!urls.has(item.id)) urls.set(item.id, URL.createObjectURL(item.blob));
    return urls.get(item.id);
  }

  function addOptions(select, selected) {
    select.replaceChildren();
    categories.forEach(category => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      select.append(option);
    });
    if (categories.includes(selected)) select.value = selected;
  }

  function buildFilters(container, current, onChange) {
    container.replaceChildren();
    ["All", ...categories].forEach(category => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = category;
      button.classList.toggle("active", category === current);
      button.setAttribute("aria-pressed", String(category === current));
      button.addEventListener("click", () => onChange(category));
      container.append(button);
    });
  }

  function updateGallery() {
    const photoItems = items.filter(item => item.kind === "photo").map(item => ({
      ...item, file: sourceFor(item)
    }));
    const videoItems = items.filter(item => item.kind === "video" &&
      (videoFilter === "All" || item.category === videoFilter)).map(item => ({
      ...item, file: sourceFor(item), poster: item.poster || "",
      detail: item.category
    }));

    photos.splice(0, photos.length, ...photoItems);
    edits.splice(0, edits.length, ...videoItems);
    buildFilters(photoFilters, photoFilter, category => {
      photoFilter = category;
      updateGallery();
    });
    buildFilters(videoFilters, videoFilter, category => {
      videoFilter = category;
      updateGallery();
    });
    renderPhotos(photoFilter);
    motionGrid.replaceChildren();
    renderEdits();

    // Old demo notes should disappear as soon as those demo items are gone.
    for (const [section, kind] of [["photos", "photo"], ["motion", "video"]]) {
      const note = document.querySelector("#" + section + " .demo-note");
      if (note) note.hidden = !items.some(item => item.kind === kind && !item.blob && /^images\/photo-\d+\.jpg$|^videos\/edit-\d+\.mp4$/.test(item.file || ""));
    }
  }

  function updateCategoryControls() {
    const selected = editCategory.value;
    const previousDestination = moveDestination.value;
    addOptions(editCategory, selected);
    const current = editCategory.value;
    renameCategory.value = current;
    moveDestination.replaceChildren();
    const alternatives = categories.filter(category => category !== current);
    alternatives.forEach(category => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      moveDestination.append(option);
    });
    if (alternatives.includes(previousDestination)) moveDestination.value = previousDestination;
    const assigned = items.filter(item => item.category === current).length;
    editCategory.disabled = categoryBusy || !current;
    renameCategory.disabled = categoryBusy || !current;
    renameButton.disabled = categoryBusy || !current;
    moveDestination.disabled = categoryBusy || !assigned || !alternatives.length;
    deleteCategoryButton.disabled = categoryBusy || !current || (assigned > 0 && !alternatives.length);

    if (!current) {
      categoryNote.textContent = "Create a category above to start organizing media.";
    } else if (assigned > 0 && !alternatives.length) {
      categoryNote.textContent = assigned + " item(s). Create another category before removing this one.";
    } else if (assigned > 0) {
      categoryNote.textContent = assigned + " item(s) will be moved to the selected category if you remove this one.";
    } else {
      categoryNote.textContent = "This category is empty and can be removed.";
    }
  }

  function restoreOrder(records, savedOrder) {
    const byId = new Map(records.map(item => [item.id,item]));
    const ordered = [];
    for (const id of Array.isArray(savedOrder) ? savedOrder : []) {
      if (byId.has(id)) {
        ordered.push(byId.get(id));
        byId.delete(id);
      }
    }
    return [...ordered, ...byId.values()];
  }

  // Reorder only matching slots, leaving all other types/categories in place.
  function reorderItems(records, visibleIds, movingId, targetId) {
    const positions = records.map((item, index) => visibleIds.includes(item.id) ? index : -1).filter(index => index >= 0);
    const subset = positions.map(index => records[index]);
    const from = subset.findIndex(item => item.id === movingId);
    const to = subset.findIndex(item => item.id === targetId);
    if (from < 0 || to < 0 || from === to) return records;
    const [moving] = subset.splice(from, 1);
    subset.splice(to, 0, moving);
    const next = records.slice();
    positions.forEach((position, index) => { next[position] = subset[index]; });
    return next;
  }

  function sameKindVisible(item) {
    return items.filter(candidate => candidate.kind === item.kind &&
      (listCategoryFilter === "All" || candidate.category === listCategoryFilter));
  }

  async function saveReorder(item, targetId) {
    if (reorderBusy || categoryBusy || !database) return;
    const ids = sameKindVisible(item).map(candidate => candidate.id);
    const next = reorderItems(items, ids, item.id, targetId);
    if (next === items) return;
    reorderBusy = true;
    const controls = [...list.querySelectorAll("button, select")];
    const states = controls.map(control => control.disabled);
    controls.forEach(control => control.disabled = true);
    try {
      await write(["settings"], tx => tx.objectStore("settings").put(next.map(item => item.id), "mediaOrder"));
      items = next;
      updateGallery();
      updateList();
      report("Gallery order saved.");
    } catch (error) {
      report("Could not save the order: " + error.message, true);
    } finally {
      reorderBusy = false;
      controls.forEach((control, index) => control.disabled = states[index]);
    }
  }

  function updateList() {
    addOptions(uploadCategory, uploadCategory.value);
    updateCategoryControls();
    const listCategory = manager.querySelector("#am-list-category");
    if (listCategoryFilter !== "All" && !categories.includes(listCategoryFilter)) listCategoryFilter = "All";
    listCategory.replaceChildren();
    for (const category of ["All", ...categories]) {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category === "All" ? "All categories" : category;
      listCategory.append(option);
    }
    listCategory.value = listCategoryFilter;
    list.replaceChildren();
    const visible = items.filter(item => (listFilter === "all" || item.kind === listFilter) &&
      (listCategoryFilter === "All" || item.category === listCategoryFilter));
    if (!visible.length) {
      const empty = document.createElement("p");
      empty.className = "am-empty";
      empty.textContent = "No media here yet.";
      list.append(empty);
      return;
    }
    visible.forEach(item => {
      const entry = document.createElement("div");
      entry.className = "am-entry";

      let thumb;
      if (item.kind === "photo" || item.poster) {
        thumb = document.createElement("img");
        thumb.src = item.kind === "photo" ? sourceFor(item) : item.poster;
        thumb.alt = "";
        thumb.loading = "lazy";
      } else {
        thumb = document.createElement("div");
        thumb.textContent = "▶";
        thumb.setAttribute("aria-hidden", "true");
      }
      thumb.className = "am-preview";

      const name = document.createElement("div");
      name.className = "am-name";
      name.textContent = item.title || "Untitled";
      const kind = document.createElement("small");
      kind.textContent = item.kind === "photo" ? "Photo" : "Video";
      name.append(kind);

      const select = document.createElement("select");
      select.setAttribute("aria-label", "Category for " + item.title);
      addOptions(select, item.category);
      select.addEventListener("change", async () => {
        const category = select.value;
        select.disabled = true;
        try {
          const updated = {...item, category};
          await write(["media"], tx => tx.objectStore("media").put(updated));
          items = items.map(existing => existing.id === item.id ? updated : existing);
          updateGallery();
          updateList();
          report("Moved to " + category + ".");
        } catch (error) {
          select.value = item.category;
          report("Could not move this file: " + error.message, true);
        } finally { select.disabled = false; }
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "am-action am-remove";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", "Remove " + item.title);
      remove.addEventListener("click", async () => {
        if (!confirm("Remove this item from your archive? Your original file on your computer will not be deleted.")) return;
        remove.disabled = true;
        try {
          const remaining = items.filter(existing => existing.id !== item.id);
          await write(["media", "settings"], tx => {
            tx.objectStore("media").delete(item.id);
            tx.objectStore("settings").put(remaining.map(item => item.id), "mediaOrder");
          });
          items = remaining;
          updateGallery();
          updateList();
          if (urls.has(item.id)) {
            URL.revokeObjectURL(urls.get(item.id));
            urls.delete(item.id);
          }
          report("Removed from archive.");
        } catch (error) {
          report("Could not remove this file: " + error.message, true);
          remove.disabled = false;
        }
      });
      const actions = document.createElement("div");
      actions.className = "am-order-actions";
      const grip = document.createElement("span");
      grip.className = "am-drag-handle";
      grip.textContent = "⠿";
      grip.title = "Drag to reorder";
      grip.draggable = true;
      grip.setAttribute("aria-hidden", "true");

      const siblings = sameKindVisible(item);
      const index = siblings.findIndex(candidate => candidate.id === item.id);
      const up = document.createElement("button");
      const down = document.createElement("button");
      for (const [button, label, symbol, neighbor] of [
        [up, "Move up", "↑", siblings[index - 1]],
        [down, "Move down", "↓", siblings[index + 1]]
      ]) {
        button.type = "button";
        button.className = "am-action";
        button.textContent = symbol;
        button.title = label;
        button.setAttribute("aria-label", label + " " + item.title);
        button.disabled = !neighbor;
        if (neighbor) button.addEventListener("click", () => saveReorder(item, neighbor.id));
      }

      grip.addEventListener("dragstart", event => {
        if (reorderBusy || categoryBusy) { event.preventDefault(); return; }
        draggedId = item.id;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", item.id);
        entry.classList.add("dragging");
      });
      grip.addEventListener("dragend", () => {
        draggedId = null;
        list.querySelectorAll(".drag-over,.dragging").forEach(row => row.classList.remove("drag-over","dragging"));
      });
      entry.addEventListener("dragover", event => {
        if (!draggedId || draggedId === item.id || !siblings.some(candidate => candidate.id === draggedId)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        entry.classList.add("drag-over");
      });
      entry.addEventListener("dragleave", event => {
        if (!entry.contains(event.relatedTarget)) entry.classList.remove("drag-over");
      });
      entry.addEventListener("drop", event => {
        event.preventDefault();
        const moved = siblings.find(candidate => candidate.id === draggedId);
        entry.classList.remove("drag-over");
        if (moved) saveReorder(moved, item.id);
      });

      actions.append(grip, up, down, remove);
      entry.append(thumb, name, select, actions);
      list.append(entry);
    });
  }

  // Update the category and its media together in one database transaction.
  async function changeCategory(from, to, remove) {
    if (categoryBusy) return;
    categoryBusy = true;
    const otherControls = [...manager.querySelectorAll("#am-category-form button, #am-upload-form button, #am-list button, #am-list select")];
    const previousStates = otherControls.map(control => control.disabled);
    otherControls.forEach(control => control.disabled = true);
    updateCategoryControls();
    try {
      const nextCategories = remove
        ? categories.filter(category => category !== from)
        : categories.map(category => category === from ? to : category);
      const changedItems = items.filter(item => item.category === from)
        .map(item => ({...item, category: to}));

      await write(["media", "settings"], tx => {
        const store = tx.objectStore("media");
        changedItems.forEach(item => store.put(item));
        tx.objectStore("settings").put(nextCategories, "categories");
      });
      const changedById = new Map(changedItems.map(item => [item.id, item]));
      items = items.map(item => changedById.get(item.id) || item);
      categories = nextCategories;

      if (photoFilter === from) photoFilter = remove ? "All" : to;
      if (videoFilter === from) videoFilter = remove ? "All" : to;
      updateGallery();
      updateList();
      if (!remove) {
        editCategory.value = to;
        updateCategoryControls();
      }
      report(remove ? "Category removed. All media kept." : "Category renamed to " + to + ".");
    } catch (error) {
      report("Could not save the category change: " + error.message, true);
    } finally {
      categoryBusy = false;
      otherControls.forEach((control, index) => control.disabled = previousStates[index]);
      updateCategoryControls();
    }
  }

  editCategory.addEventListener("change", updateCategoryControls);

  renameButton.addEventListener("click", () => {
    const from = editCategory.value;
    const to = renameCategory.value.trim();
    if (!from || !to || to.toLowerCase() === "all") {
      report("Choose a valid category name.", true);
      return;
    }
    if (from === to) {
      report("Enter a different name to rename the category.");
      return;
    }
    if (categories.some(category => category !== from && category.toLowerCase() === to.toLowerCase())) {
      report("That category name already exists.", true);
      return;
    }
    changeCategory(from, to, false);
  });

  deleteCategoryButton.addEventListener("click", () => {
    const from = editCategory.value;
    const assigned = items.filter(item => item.category === from).length;
    const to = moveDestination.value;
    if (!from) return;
    if (assigned && (!to || to === from)) {
      report("Select a category to move the remaining media to.", true);
      return;
    }
    const message = assigned
      ? "Remove " + from + " and move " + assigned + " item(s) to " + to + "?"
      : "Remove the empty category " + from + "?";
    if (confirm(message)) changeCategory(from, to, true);
  });

  manager.querySelector("#am-category-form").addEventListener("submit", async event => {
    event.preventDefault();
    const input = manager.querySelector("#am-new-category");
    const name = input.value.trim();
    if (!name || name.toLowerCase() === "all") {
      report("Choose a different category name.", true);
      return;
    }
    if (categories.some(category => category.toLowerCase() === name.toLowerCase())) {
      report("That category already exists.", true);
      return;
    }
    const button = event.currentTarget.querySelector("button");
    button.disabled = true;
    try {
      const updated = [...categories, name];
      await write(["settings"], tx => tx.objectStore("settings").put(updated, "categories"));
      categories = updated;
      updateGallery();
      updateList();
      uploadCategory.value = name;
      input.value = "";
      report("Category added.");
    } catch (error) { report("Could not add the category: " + error.message, true); }
    finally { button.disabled = false; }
  });

  manager.querySelector("#am-upload-form").addEventListener("submit", async event => {
    event.preventDefault();
    const input = manager.querySelector("#am-files");
    const category = uploadCategory.value;
    const button = event.currentTarget.querySelector("button");
    const selected = [...input.files];
    const supported = /\.(jpe?g|png|webp|gif|avif|mp4|webm|mov)$/i;
    if (!selected.length || !categories.includes(category)) return;
    if (selected.some(file => !supported.test(file.name))) {
      report("Please choose supported image or video files.", true);
      return;
    }
    button.disabled = true;
    report("Saving " + selected.length + " file(s)…");
    try {
      const added = selected.map((file, index) => ({
        id: globalThis.crypto?.randomUUID?.() || Date.now() + "-" + index + "-" + Math.random(),
        kind: /\.(mp4|webm|mov)$/i.test(file.name) ? "video" : "photo",
        title: file.name.replace(/\.[^.]+$/, ""),
        category,
        blob: file
      }));
      const next = [...items, ...added];
      await write(["media", "settings"], tx => {
        const store = tx.objectStore("media");
        added.forEach(item => store.put(item));
        tx.objectStore("settings").put(next.map(item => item.id), "mediaOrder");
      });
      items = next;
      if (added.some(item => item.kind === "photo")) photoFilter = category;
      if (added.some(item => item.kind === "video")) videoFilter = category;
      updateGallery();
      updateList();
      input.value = "";
      report(added.length + " file(s) added to " + category + ".");
    } catch (error) {
      report("Could not save the files. Your browser storage may be full. " + error.message, true);
    } finally { button.disabled = false; }
  });

  manager.querySelector("#am-list-filter").addEventListener("change", event => {
    listFilter = event.target.value;
    updateList();
  });
  manager.querySelector("#am-list-category").addEventListener("change", event => {
    listCategoryFilter = event.target.value;
    updateList();
  });
  manage.addEventListener("click", () => {
    updateList();
    manager.showModal();
  });
  manager.querySelector(".am-close").addEventListener("click", () => manager.close());
  manager.addEventListener("click", event => {
    if (event.target === manager) manager.close();
  });


  // Standard ZIP (stored entries), built entirely in the browser.
  const crcTable = Uint32Array.from({length:256}, (_, index) => {
    let value = index;
    for (let bit = 0; bit < 8; bit++) value = (value & 1) ? (0xedb88320 ^ (value >>> 1)) : value >>> 1;
    return value >>> 0;
  });

  async function zipFiles(files) {
    const parts = [], central = [];
    let offset = 0, centralSize = 0;
    const encoder = new TextEncoder();
    if (files.size > 65535) throw new Error("Too many files for one ZIP.");
    for (const [name, blob] of files) {
      const filename = encoder.encode(name);
      if (filename.length > 65535 || blob.size >= 0xffffffff) throw new Error("A file is too large to export.");
      const data = new Uint8Array(await blob.arrayBuffer());
      let crc = 0xffffffff;
      for (const byte of data) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8);
      crc = (crc ^ 0xffffffff) >>> 0;

      const local = new Uint8Array(30 + filename.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x800, true);
      lv.setUint16(12, 33, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, blob.size, true);
      lv.setUint32(22, blob.size, true);
      lv.setUint16(26, filename.length, true);
      local.set(filename, 30);

      const record = new Uint8Array(46 + filename.length);
      const cv = new DataView(record.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x800, true);
      cv.setUint16(14, 33, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, blob.size, true);
      cv.setUint32(24, blob.size, true);
      cv.setUint16(28, filename.length, true);
      cv.setUint32(42, offset, true);
      record.set(filename, 46);
      parts.push(local, blob);
      central.push(record);
      offset += local.length + blob.size;
      centralSize += record.length;
      if (offset + centralSize >= 0xffffffff) throw new Error("The archive exceeds the ZIP size limit.");
    }
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.size, true);
    ev.setUint16(10, files.size, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end], {type:"application/zip"});
  }

  function textFile(text) { return new Blob([text], {type:"text/plain;charset=utf-8"}); }

  function localPath(value) {
    const clean = (value || "").split(/[?#]/)[0].replace(/^\.\//, "");
    if (!clean || clean.startsWith("/") || clean.includes("..") || /^[a-z]+:/i.test(clean)) return null;
    try { return decodeURIComponent(clean); } catch { return clean; }
  }

  function replaceGalleryArray(script, name, data) {
    const pattern = new RegExp("(const\\s+" + name + "\\s*=\\s*)\\[[\\s\\S]*?\\]\\s*;");
    if (!pattern.test(script)) throw new Error("Could not find the " + name + " gallery in script.js.");
    return script.replace(pattern, (_, prefix) => prefix + JSON.stringify(data, null, 2) + ";");
  }

  async function exportWebsite(selectedFiles) {
    const inputFiles = new Map();
    for (const file of selectedFiles) {
      const path = file.webkitRelativePath.split("/").slice(1).join("/");
      inputFiles.set(path, file);
    }
    for (const name of ["index.html","style.css","script.js"]) {
      if (!inputFiles.has(name)) throw new Error("Select your alice.archive folder, containing index.html, style.css and script.js.");
    }

    const files = new Map();
    const exportedPhotos = [], exportedVideos = [];
    const selectedItems = [...items];
    const savedCategoryNames = [...categories];

    function copyAsset(reference) {
      const path = localPath(reference);
      if (!path) return reference;
      if (!inputFiles.has(path)) throw new Error("Missing file: " + path);
      files.set(path, inputFiles.get(path));
      return reference;
    }

    for (const [index, item] of selectedItems.entries()) {
      let file;
      if (item.blob) {
        const extension = (item.blob.name || item.title || "").match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase()
          || (item.kind === "photo" ? "jpg" : "mp4");
        file = (item.kind === "photo" ? "images/" : "videos/") + "archive-upload-" + index + "." + extension;
        // Avoid a collision with any file in the original project.
        while (inputFiles.has(file) || files.has(file)) file = file.replace(/\.[^.]+$/, suffix => "-copy" + suffix);
        files.set(file, item.blob);
      } else {
        file = copyAsset(item.file);
      }
      const entry = {file, title:item.title || "Untitled", category:item.category};
      if (item.kind === "photo") exportedPhotos.push(entry);
      else {
        entry.poster = item.poster ? copyAsset(item.poster) : "";
        entry.detail = item.category;
        exportedVideos.push(entry);
      }
    }

    // Export the current source, not the live editor's private controls.
    const html = await inputFiles.get("index.html").text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("script[src]").forEach(script => {
      if (/media-manager\.js(?:[?#].*)?$/i.test(script.getAttribute("src"))) script.remove();
    });
    const filter = doc.querySelector("#photos .filter");
    if (!filter) throw new Error("The photography category section could not be found.");
    filter.replaceChildren();
    for (const category of ["All", ...savedCategoryNames]) {
      const button = doc.createElement("button");
      button.type = "button";
      button.dataset.filter = category;
      button.textContent = category;
      button.classList.toggle("active", category === "All");
      button.setAttribute("aria-pressed", String(category === "All"));
      filter.append(button);
    }

    // Use gallery photos on the home page so deleted placeholder photographs are not copied there.
    const heroImages = doc.querySelectorAll(".hero-images img");
    heroImages.forEach((image, index) => {
      if (!exportedPhotos.length) { image.closest("figure")?.remove(); return; }
      const item = exportedPhotos[index % exportedPhotos.length];
      image.setAttribute("src", item.file);
      image.setAttribute("alt", item.title);
    });
    for (const [section, kind] of [["photos","photo"], ["motion","video"]]) {
      if (!selectedItems.some(item => item.kind === kind && !item.blob && /^(images\/photo-\d+\.jpg|videos\/edit-\d+\.mp4)$/.test(item.file || ""))) {
        doc.querySelector("#" + section + " .demo-note")?.remove();
      }
    }

    // Include assets used by other existing HTML and CSS elements.
    for (const element of doc.querySelectorAll("img[src], video[src], audio[src], source[src], video[poster], link[rel=icon][href]")) {
      const reference = element.getAttribute("src") || element.getAttribute("poster") || element.getAttribute("href");
      const path = localPath(reference);
      if (path && !files.has(path)) copyAsset(reference);
    }

    let script = await inputFiles.get("script.js").text();
    script = replaceGalleryArray(script, "photos", exportedPhotos);
    script = replaceGalleryArray(script, "edits", exportedVideos);

    // Video categories on the published page; no browser database required.
    const publicVideoFilters = `
(() => {
  const allEdits = edits.slice();
  const filters = document.createElement("div");
  filters.className = "filter";
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Video categories");
  document.querySelector("#motion .section-header").append(filters);
  const categories = ${JSON.stringify(savedCategoryNames)};
  for (const category of ["All", ...categories]) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = category;
    button.classList.toggle("active", category === "All");
    button.setAttribute("aria-pressed", String(category === "All"));
    button.addEventListener("click", () => {
      edits.splice(0, edits.length, ...allEdits.filter(edit => category === "All" || edit.category === category));
      motionGrid.replaceChildren();
      renderEdits();
      filters.querySelectorAll("button").forEach(other => {
        other.classList.toggle("active", other === button);
        other.setAttribute("aria-pressed", String(other === button));
      });
    });
    filters.append(button);
  }
})();
`;
    const css = await inputFiles.get("style.css").text();
    for (const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
      const path = localPath(match[1].trim());
      if (path && !files.has(path)) copyAsset(path);
    }
    files.set("style.css", textFile(css + "\n#photos .filter,#motion .filter{flex-wrap:wrap;max-width:100%;border-radius:22px}\n"));
    files.set("script.js", textFile(script + "\n" + publicVideoFilters));
    files.set("index.html", textFile("<!DOCTYPE html>\n" + doc.documentElement.outerHTML));
    files.set(".nojekyll", textFile(""));
    const oversized = [...files].filter(([,file]) => file.size > 25 * 1024 * 1024).map(([name]) => name);

    report("Creating ZIP…");
    const zip = await zipFiles(files);
    const url = URL.createObjectURL(zip);
    const link = document.createElement("a");
    link.href = url;
    link.download = "alice-archive-public.zip";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    report("Export downloaded. Extract and preview index.html before hosting." +
      (oversized.length ? " These files exceed GitHub’s 25 MiB browser limit: " + oversized.join(", ") : ""));
  }

  const exportButton = manager.querySelector("#am-export-button");
  const exportFolder = manager.querySelector("#am-export-folder");
  exportButton.addEventListener("click", () => exportFolder.click());
  exportFolder.addEventListener("change", async () => {
    if (!exportFolder.files.length) return;
    exportButton.disabled = true;
    report("Preparing your public website…");
    try {
      await exportWebsite([...exportFolder.files]);
    } catch (error) {
      report("Export failed: " + error.message, true);
    } finally {
      exportFolder.value = "";
      exportButton.disabled = false;
    }
  });

  async function initialize() {
    try {
      database = await openDatabase();
      const savedCategories = await read("settings", "categories");
      if (savedCategories === undefined) {
        if (!categories.length) categories = ["Uncategorized"];
        await write(["media", "settings"], tx => {
          const store = tx.objectStore("media");
          initialItems.forEach(item => store.put(item));
          tx.objectStore("settings").put(categories, "categories");
          tx.objectStore("settings").put(initialItems.map(item => item.id), "mediaOrder");
        });
      } else {
        categories = savedCategories;
        const storedItems = await read("media");
        const storedOrder = await read("settings", "mediaOrder");
        items = restoreOrder(storedItems, storedOrder);
        if (!Array.isArray(storedOrder)) {
          await write(["settings"], tx => tx.objectStore("settings").put(items.map(item => item.id), "mediaOrder"));
        }
      }
      updateGallery();
      updateList();
      manage.disabled = false;
    } catch (error) {
      console.error(error);
      manage.disabled = false;
      manage.addEventListener("click", () => report("Browser storage is unavailable. Reopen the page in Chrome with normal browsing or use a local server.", true));
      manager.querySelectorAll("form button, #am-rename-button, #am-delete-category, #am-export-button").forEach(button => button.disabled = true);
      report("Browser storage is unavailable. Changes cannot be saved.", true);
    }
  }

  initialize();
})();
