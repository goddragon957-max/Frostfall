'use strict';
// Each hero uses the animation channels of its own GLB. Keep game input timing
// independent from the duration and frame rate of the source action.
const mage = {
  idle:'magic_idle', run:'standard_run', attack:'magic_1h_forward', power:'magic_1h_sweep',
  slash:'magic_2h_blast', block:'blocking', hurt:'hit_reaction', ult:'summon_spell'
};
const archer = {
  ...mage, idle:'bow_overdraw', run:'fast_run', attack:'shooting_arrow',
  power:'bow_overdraw', slash:'shooting_arrow', block:'running_slide', ult:'magic_1h_upward'
};
const heavy = {
  ...mage, idle:'great_sword_idle', run:'slow_run', attack:'great_sword_attack',
  power:'great_sword_power_up', slash:'great_sword_slash', ult:'great_sword_spin_attack'
};
const guard = {
  idle:'sword_and_shield_idle', run:'sword_and_shield_run', attack:'sword_and_shield_attack',
  slash:'sword_and_shield_slash', block:'sword_and_shield_block', power:'sword_and_shield_power_up',
  hurt:'hit_reaction'
};
const clips = {
  paladin:guard,
  frost:{...mage, power:'magic_2h_slam', slash:'magic_1h_upward', ult:'magic_spell_casting'},
  assassin:{...mage, idle:'ninja_idle', run:'sprint', attack:'double_dagger_stab',
    power:'sword_inward_slash', slash:'sword_outward_slash', block:'running_slide', ult:'one_hand_sword_combo'},
  pyro:{...mage, attack:'fireball', power:'magic_2h_blast', slash:'summon_spell', ult:'magic_2h_slam'},
  wraith:{...heavy, attack:'sword_inward_slash', power:'summon_spell', slash:'great_sword_spin_attack', ult:'magic_2h_slam'},
  valkyrie:{...guard, attack:'thrust_slash', power:'magic_1h_upward', slash:'sword_outward_slash', ult:'magic_2h_blast'},
  ranger:archer,
  stormcaller:{...mage, attack:'magic_1h_sweep', power:'magic_2h_beam', slash:'magic_1h_upward'},
  reaper:{...heavy, attack:'great_sword_slash', power:'magic_1h_sweep', slash:'heavy_weapon_swing'},
  berserker:{...heavy, attack:'heavy_weapon_swing', power:'roar', slash:'great_sword_attack'},
  tide:{...mage, attack:'thrust_slash', power:'magic_2h_slam', slash:'magic_1h_sweep', ult:'magic_2h_beam'},
  geomancer:{...heavy, attack:'heavy_weapon_swing', power:'magic_2h_slam', slash:'great_sword_attack', ult:'great_sword_jump_attack'},
  alchemist:{...mage, idle:'breathing_idle', attack:'grenade_throw', power:'magic_heal', slash:'fireball'},
  sentinel:{...guard, power:'sword_and_shield_kick', ult:'sword_and_shield_power_up'},
  bard:{...mage, idle:'happy_idle', attack:'magic_1h_sweep', power:'magic_heal', slash:'casting_spell', ult:'magic_spell_casting'},
  monk:{...mage, idle:'boxing_stance', run:'fast_run', attack:'combo_punch', power:'jab_cross',
    slash:'thrust_kick', block:'blocking', ult:'hurricane_kick'},
  druid:{...mage, attack:'magic_1h_upward', power:'summon_spell', slash:'magic_heal', ult:'magic_2h_slam'},
  chronist:{...mage, idle:'breathing_idle', attack:'magic_1h_forward', power:'casting_spell', slash:'magic_2h_beam', ult:'magic_1h_upward'},
  gunslinger:{...mage, idle:'pistol_idle', run:'fast_run', attack:'drawing_gun',
    power:'grenade_throw', slash:'turnaround_aim', block:'running_slide', ult:'firing_rifle'},
  oracle:{...mage, attack:'magic_1h_sweep', power:'magic_heal', slash:'magic_1h_upward', ult:'magic_2h_beam'},
  necro:{...mage, power:'summon_spell', slash:'magic_2h_slam', ult:'casting_spell'},
  stormranger:{...archer, power:'magic_2h_beam', ult:'bow_overdraw'},
  chrono:{...mage, attack:'magic_2h_beam', power:'magic_spell_casting', slash:'magic_2h_slam', ult:'magic_1h_upward'}
};
module.exports = clips;
