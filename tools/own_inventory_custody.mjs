// Read-only projection of an already authenticated world; no acquisition authority.
export const METEORITE_ITEM_ID = 'METEORITE-FRAGMENT';
export const INERT_METEORITE_ITEM_ID = 'METEORITE-INERT';
export function projectOwnInventory(world, includeAwakening = false) {
  const rows = world.economy.shop.inventory.filter(row => row.quantity > 0)
    .map(row => ({item_id: row.item_id, quantity: row.quantity}));
  if (!includeAwakening) return rows;
  const a = world.awakening?.acquisition;
  if (!a || a.world !== world.world_id || a.epoch !== world.epoch_id ||
      a.revision !== world.revision || !Object.hasOwn(a.actors, world.player.actor_id)) {
    throw Error('inventory acquisition scope mismatch');
  }
  if (rows.some(row => [METEORITE_ITEM_ID, INERT_METEORITE_ITEM_ID].includes(row.item_id))) throw Error('inventory item identity collision');
  const owned = Object.values(a.fragments).filter(fragment => fragment.custodian === world.player.actor_id);
  if (owned.some(fragment => typeof fragment.inert !== 'boolean')) throw Error('invalid fragment state');
  const active = owned.filter(fragment => !fragment.inert).length;
  const inert = owned.length - active;
  if (active > 0) rows.push({item_id: METEORITE_ITEM_ID, quantity: active});
  if (inert > 0) rows.push({item_id: INERT_METEORITE_ITEM_ID, quantity: inert});
  return rows;
}
