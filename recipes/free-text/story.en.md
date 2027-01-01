# Today’s special
lang: en
start: 2026-05-06 19:00
about: Today we take special orders.
## messages
### Chef
Chef: What can I get you?
## when start
Chef: Type anything you like.
> type: soup, stew
  Chef: You brought a bowl, right?
  ending Broth
> type:
  Chef: Can we make that liquid?
  ending Blender
## ending Broth
hint: Order soup or stew.
The spoon cost extra.
## ending Blender
hint: Type another dish.
It’s opening day at the dentist’s.
