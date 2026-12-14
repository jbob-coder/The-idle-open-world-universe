import React from 'react';
import {Text,View} from 'react-native';
import {projectOwnedInventory,projectOwnedItemUse,projectFieldDressingUse} from './owned_inventory_model.mjs';

// The integrating status editor supplies the existing Paper/Row typography.
export function OwnedInventoryPanel({view,busy,pending,Row,styles}){
 const items=projectOwnedInventory(view,{busy,pending});
 const use=projectOwnedItemUse(view,{busy,pending});
 const dressing=projectFieldDressingUse(view,{busy,pending});
 return <View>
  <Text accessibilityRole="header" style={styles.paperHeading}>Owned items</Text>
  {items===null?<Text style={styles.paperNote}>Current item ownership unavailable.</Text>:items.length===0?<Text style={styles.paperText}>No owned items.</Text>:items.map(item=><Row key={item.item_id} label={item.label} value={item.quantity}/>)}
  {use!==null&&<Text style={styles.paperText}>Available item action: {use.label}. Return to story, open Other actions, then Training and abilities. Select the action and use Continue.</Text>}
  {dressing!==null&&<Text style={styles.paperText}>Available item action: {dressing.label}. Return to story, open Other actions, then Health. Select the action and use Continue.</Text>}
  <Text style={styles.paperNote}>Item use follows current story choices. Equipment is not connected.</Text>
 </View>;
}
