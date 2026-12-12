import React from 'react';
import {Text,View} from 'react-native';
import {projectOwnedInventory} from './owned_inventory_model.mjs';

// The integrating status editor supplies the existing Paper/Row typography.
export function OwnedInventoryPanel({view,busy,pending,Row,styles}){
 const items=projectOwnedInventory(view,{busy,pending});
 return <View>
  <Text accessibilityRole="header" style={styles.paperHeading}>Owned items</Text>
  {items===null?<Text style={styles.paperNote}>Current item ownership unavailable.</Text>:items.length===0?<Text style={styles.paperText}>No owned items.</Text>:items.map(item=><Row key={item.item_id} label={item.label} value={item.quantity}/>)}
  <Text style={styles.paperNote}>Current ownership only. Item use and equipment are not connected here.</Text>
 </View>;
}
