-- This isolated demo store is for synthetic positions only.
use identity guests
use personas alice, bob, casey

table positions:
  owner: principal
  latitudeE6: int -90000000..90000000
  longitudeE6: int -180000000..180000000
  origin: enum('device', 'preview')
  unique owner
  cap 24
  public 'Synthetic locations shared by every participant in this demo deployment'
  insert <- .owner = viewer
  update <- .owner = viewer
  delete <- .owner = viewer
  ephemeral 12s

query activeDevices():
  return positions first 24 by .id { id, latitudeE6, longitudeE6, origin }

mutation reportPosition(latitudeE6: int -90000000..90000000, longitudeE6: int -180000000..180000000, origin: enum('device', 'preview')):
  upsert positions[owner = viewer] { latitudeE6, longitudeE6, origin }

invariant positions.insert only .owner = viewer
invariant positions.update only .owner = viewer
invariant positions.delete only .owner = viewer
