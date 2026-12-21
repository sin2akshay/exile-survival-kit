"""Writes an ItemCard mod line from the RePoE mod table, so guide cards use real tiers.
Usage: python3 -I scripts/kb/mod_line.py /path/to/mods.json
In code:  from mod_line import load, line
  line(d, ["gloves"], "IncreasedLife", 82, "prefix")  ->  '{ t: "+62 to maximum Life", k: "prefix", range: "(60–79)" }'
`ilvl` only picks which tier to show (the highest tier at or below it); it does not enforce the level gate.
Value shown = middle of the tier's range. Text templates are listed below; add one for any family you use."""
import json,sys
T={ # family -> text, values in stat order
'IncreasedLife':"+{0} to maximum Life",'IncreasedMana':"+{0} to maximum Mana",
'FireResistance':"+{0}% to Fire Resistance",'ColdResistance':"+{0}% to Cold Resistance",'LightningResistance':"+{0}% to Lightning Resistance",'ChaosResistance':"+{0}% to Chaos Resistance",
'AllResistances':"+{0}% to all Elemental Resistances",'Strength':"+{0} to Strength",'Dexterity':"+{0} to Dexterity",'Intelligence':"+{0} to Intelligence",'AllAttributes':"+{0} to all Attributes",
'ItemFoundRarityIncrease':"{0}% increased Rarity of Items found",'ItemFoundRarityIncreasePrefix':"{0}% increased Rarity of Items found",
'IncreasedAccuracy':"+{0} to Accuracy Rating",'CriticalStrikeChance':"{0}% increased Critical Hit Chance",'IncreasedAttackSpeed':"{0}% increased Attack Speed",
'LocalIncreasedAttackSpeed':"{0}% increased Attack Speed",'LocalPhysicalDamagePercent':"{0}% increased Physical Damage",'LocalPhysicalDamage':"Adds {0} to {1} Physical Damage",
'LocalIncreasedPhysicalDamagePercentAndAccuracyRating':"{0}% increased Physical Damage, +{1} to Accuracy Rating",
'GlobalIncreaseMeleeSkillGemLevel':"+{0} to Level of all Melee Skills",'GlobalIncreaseMeleeSkillGemLevelWeapon':"+{0} to Level of all Melee Skills",
'GlobalIncreaseProjectileSkillGemLevelWeapon':"+{0} to Level of all Projectile Skills",'GlobalIncreaseSpellSkillGemLevelWeapon':"+{0} to Level of all Spell Skills",
'WandMoreSpellDamage':"{0}% more Spell Damage",'IncreasedCastSpeed':"{0}% increased Cast Speed",
'DamageGainedAsCold':"Gain {0}% of Damage as Extra Cold Damage",'DamageGainedAsFire':"Gain {0}% of Damage as Extra Fire Damage",'DamageGainedAsLightning':"Gain {0}% of Damage as Extra Lightning Damage",
'LocalCriticalStrikeChance':"{0}% increased Critical Hit Chance",'LocalFireDamage':"Adds {0} to {1} Fire Damage",'LocalColdDamage':"Adds {0} to {1} Cold Damage",'LocalLightningDamage':"Adds {0} to {1} Lightning Damage",
'IncreasedWeaponElementalDamagePercent':"{0}% increased Elemental Damage with Attacks",'PhysicalDamage':"Adds {0} to {1} Physical Damage to Attacks",
'LocalIncreasedBlockPercentage':"+{0}% to Block chance",'LocalEvasionRatingIncreasePercent':"{0}% increased Evasion Rating",'LocalEnergyShieldPercent':"{0}% increased Energy Shield",
'LocalPhysicalDamageReductionRatingPercent':"{0}% increased Armour",'StunThreshold':"+{0} to Stun Threshold",'MovementVelocity':"{0}% increased Movement Speed",
'BaseSpirit':"+{0} to Spirit",'LocalAttributeRequirements':"{0}% reduced Attribute Requirements",'AdditionalAmmo':"Loads {0} additional bolts",
}
DEFTAGS={'str':'str_armour','dex':'dex_armour','int':'int_armour'}
def load(p): return json.load(open(p))
def fam(d,tags,family):
    out=[]
    for k,m in d.items():
        if m.get('domain')!='item' or m['generation_type'] not in('prefix','suffix'): continue
        if (m.get('type') or k)!=family: continue
        sw={w['tag']:w['weight'] for w in m['spawn_weights']}
        if any(sw.get(t,0)>0 for t in tags): out.append(m)
    return sorted(out,key=lambda m:m['required_level'])
def line(d,tags,family,ilvl,k=None,note=None):
    ms=fam(d,tags,family)
    if not ms: raise SystemExit(f"no mod {family} for {tags}")
    ok=[m for m in ms if m['required_level']<=ilvl] or ms[:1]
    m=ok[-1]
    k=k or m['generation_type']
    vals=[round((s['min']+s['max'])/2) for s in m['stats']]
    t=T[family].format(*vals)
    rng=' / '.join(f"({s['min']}–{s['max']})" if s['min']!=s['max'] else f"({s['min']})" for s in m['stats'])
    return '{ t: "%s", k: "%s", range: "%s" }'%(t,k,rng)
if __name__=='__main__':
    d=load(sys.argv[1])
    print(line(d,['boots'],'IncreasedLife',82,'prefix'))
T.update({'SpellCriticalStrikeChance':"{0}% increased Critical Hit Chance for Spells",'PhysicalDamageReductionRating':"+{0} to Armour",'ManaRegeneration':"{0}% increased Mana Regeneration Rate",'ThornsPhysicalDamage':"{0} to {1} Physical Thorns damage"})
T.update({'GlobalIncreaseSpellSkillGemLevel':"+{0} to Level of all Spell Skills"})
T.update({'IgniteEffect':"{0}% increased Magnitude of Ignite you inflict",'AilmentEffect':"{0}% increased Magnitude of Ailments you inflict",'FasterAilmentDamage':"Damaging Ailments deal damage {0}% faster",
 'DamagingAilmentDuration':"{0}% increased Duration of Damaging Ailments on Enemies",'ElementalExposureEffect':"{0}% increased Exposure Effect",'BleedDotMultiplier':"{0}% increased Magnitude of Bleeding you inflict",'PoisonEffect':"{0}% increased Magnitude of Poison you inflict"})
