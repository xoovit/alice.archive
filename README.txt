ALICE.ARCHIVE — Still frames. Moving stories.

HOW TO OPEN
1. Extract the entire ZIP file (right-click > Extract All on Windows).
2. Open the alice.archive folder. Double-click index.html to launch in Chrome.
3. To edit, right-click index.html, style.css or script.js and choose Edit with Notepad++.
4. Press Ctrl+S after every edit, then refresh Chrome.

HOW TO ADD YOUR PHOTOS
Put your images in the images folder. Open script.js.
At the top, change an item's file, title and category:
{file:"images/my-photo.jpg",title:"My photo",category:"Nature"},
Add more entries before the closing ]; in the photos list.
For new categories, add another filter button in index.html, matching the category.
The home page has three image tags under "hero-images"; change their src attributes too.
Remove the demo photograph note in index.html once all images are yours.

HOW TO ADD VIDEO EDITS
Copy MP4 videos and optional thumbnail JPG files into videos and images respectively.
Change an entry in the edits list at the top of script.js:
{file:"videos/my-edit.mp4",poster:"images/my-thumbnail.jpg",title:"My edit",detail:"After Effects"},
Use H.264 MP4 for best compatibility. Videos on the grid preview with sound muted.
Click to open a larger player with sound controls. Remove the demo note when ready.

HOW TO CHANGE THE LOOK
style.css contains all colours, spacing, animation and responsive rules.
index.html contains your introduction and About section.
The included images are AI-generated placeholder photographs.
The videos are silent demo camera-motion clips made from those placeholder images.

No web server, account, PHP or database is required. Nothing is published.
Before sharing publicly, remove personal details and location metadata from your files.
