Low Poly Street Signs Pack
==========================

32 game-ready flat-shaded low poly modular roads, intersections, highways, bridges, rural & dirt roads, parking & fire/truck bays, circular traffic signals, Overpass-font street signs, barriers, sidewalk props (including a hollow roll-top dumpster with pivoted lids) and 3 ready-to-drop street assemblies. Built on a strict 12 m modular grid with 0.0000 mm seam precision, 4.0 m lanes, 5.08 m bridge clearance, ADA curb ramps, 3 LOD tiers, drivable collision, 5 weather/theme palettes and a demo town scene.

HOW THE COLOUR WORKS
Every piece uses ONE primary palette material and a compact 512 x 256 stylized texture atlas (Textures/),
plus optional emissive signal-lens and crisp sign-text materials where needed.
Swap that one PNG to re-theme your entire street network instantly across 5 included palettes:
  daylight_clean, worn_aged, wet_night, snowy_winter, desert_highway

GRID, SCALE & COLLISION
- Real-world metre scale: 4.0 m lanes (fits large emergency trucks & fire engines), 12 m / 24 m / 36 m modular tiles,
  0.0000 mm seam alignment, 5.08 m bridge clearance, 24 m bridge ramps at one steady 10.7% grade.
- 3 LOD tiers (LOD0 / LOD1 / LOD2) across tiles, signs, props and assemblies. In FBX each piece is an LOD group
  <name> holding <name>_LOD0/_LOD1/_LOD2: Unreal imports them as LODs of one mesh, Unity builds a LODGroup.

COLLISION
- Godot 4 (glTF/GLB): collision bodies import automatically. Road tiles carry a triangle-mesh body that follows the
  real surface (<name>_COL_##-colonly): asphalt at road height, curbs and sidewalks raised, nothing over empty corners.
  Props carry convex hulls (-convcolonly); signal and streetlight arms have their own hull, so traffic passes underneath.
  The ready-made assemblies and the demo town carry the collision of every piece in them.
- Unreal (FBX): props carry UCX_<name>_## convex hulls. For road tiles set Collision Complexity to
  "Use Complex Collision As Simple" so the road surface itself is the collider.
- Unity (FBX): add a Mesh Collider to road tiles (LOD0 or LOD2 mesh); props can use Mesh Colliders set to Convex.

FILES
Blender/  Complete scene in one .blend (organized collections, hidden LODs & collision, daylight_clean packed).
FBX/      One .fbx per piece: LOD group with LOD0, LOD1, LOD2; props also carry UCX_ convex hulls (Unity & Unreal).
glTF/     One .glb per piece: LOD0 + Godot 4 collision bodies (Godot 4 & three.js ready).
OBJ/      One .obj + .mtl per piece (LOD0) with texture beside them.
USD/      All LOD0 pieces in one .usdz.
Textures/ All 5 weather/theme palette PNGs.
Previews/ High-resolution preview renders.

TRIANGLES (LOD0)
Street & road signs (Overpass lettering)        32 pieces    488-4984  tris

PIECES
Sign_CurveLeft                         548 tris  (LOD1   540 / LOD2  438)   1.05 x  0.24 x 2.88 m  hulls: 1
Sign_CurveRight                        548 tris  (LOD1   540 / LOD2  424)   1.05 x  0.24 x 2.88 m  hulls: 1
Sign_DeadEnd                          1188 tris  (LOD1   619 / LOD2  549)   1.05 x  0.24 x 2.88 m  hulls: 1
Sign_DetourRight                      1240 tris  (LOD1   650 / LOD2  600)   0.93 x  0.24 x 2.60 m  hulls: 1
Sign_DoNotEnter                       1616 tris  (LOD1   705 / LOD2  681)   0.78 x  0.24 x 2.80 m  hulls: 1
Sign_HighwayGantry_24m                3320 tris  (LOD1  1222 / LOD2 1222)  22.44 x  0.84 x 7.62 m  hulls: 2
Sign_Hospital_H                        488 tris  (LOD1   446 / LOD2  410)   0.62 x  0.24 x 2.72 m  hulls: 1
Sign_KeepRight                         644 tris  (LOD1   628 / LOD2  520)   0.62 x  0.24 x 2.80 m  hulls: 1
Sign_MergeRight                        696 tris  (LOD1   656 / LOD2  540)   1.05 x  0.24 x 2.88 m  hulls: 1
Sign_NoLeftTurn                        800 tris  (LOD1   788 / LOD2  670)   0.62 x  0.24 x 2.72 m  hulls: 1
Sign_NoParking                         800 tris  (LOD1   678 / LOD2  640)   0.62 x  0.24 x 2.72 m  hulls: 1
Sign_NoRightTurn                       800 tris  (LOD1   788 / LOD2  692)   0.62 x  0.24 x 2.72 m  hulls: 1
Sign_NoUTurn                           864 tris  (LOD1   856 / LOD2  718)   0.62 x  0.24 x 2.72 m  hulls: 1
Sign_OneWay                            956 tris  (LOD1   458 / LOD2  434)   0.93 x  0.24 x 2.51 m  hulls: 1
Sign_Parking_P                         596 tris  (LOD1   474 / LOD2  438)   0.62 x  0.24 x 2.72 m  hulls: 1
Sign_PedCrossing                       588 tris  (LOD1   580 / LOD2  496)   1.05 x  0.24 x 2.88 m  hulls: 1
Sign_RailroadAdv                       812 tris  (LOD1   594 / LOD2  594)   0.85 x  0.24 x 2.79 m  hulls: 1
Sign_RoadWorkAhead                    2104 tris  (LOD1   847 / LOD2  777)   1.05 x  0.24 x 2.88 m  hulls: 1
Sign_RoundaboutAhead                  1068 tris  (LOD1  1060 / LOD2  770)   1.05 x  0.24 x 2.88 m  hulls: 1
Sign_SignalAhead                       700 tris  (LOD1   692 / LOD2  602)   1.05 x  0.24 x 2.88 m  hulls: 1
Sign_SlipperyWhenWet                  1256 tris  (LOD1  1200 / LOD2  914)   1.05 x  0.24 x 2.88 m  hulls: 1
Sign_SpeedLimit_25                    1836 tris  (LOD1   774 / LOD2  738)   0.62 x  0.24 x 2.82 m  hulls: 1
Sign_SpeedLimit_35                    1912 tris  (LOD1   793 / LOD2  757)   0.62 x  0.24 x 2.82 m  hulls: 1
Sign_SpeedLimit_45                    1676 tris  (LOD1   735 / LOD2  699)   0.62 x  0.24 x 2.82 m  hulls: 1
Sign_SpeedLimit_55                    1848 tris  (LOD1   777 / LOD2  741)   0.62 x  0.24 x 2.82 m  hulls: 1
Sign_SpeedLimit_65                    1888 tris  (LOD1   788 / LOD2  752)   0.62 x  0.24 x 2.82 m  hulls: 1
Sign_Stop                              728 tris  (LOD1   720 / LOD2  684)   0.77 x  0.24 x 2.79 m  hulls: 1
Sign_StopAhead                         552 tris  (LOD1   544 / LOD2  476)   1.05 x  0.24 x 2.88 m  hulls: 1
Sign_StreetName_Post                  4984 tris  (LOD1  1372 / LOD2 1372)   0.92 x  0.92 x 3.31 m  hulls: 1
Sign_TwoWayTraffic                     492 tris  (LOD1   484 / LOD2  414)   1.05 x  0.24 x 2.88 m  hulls: 1
Sign_WrongWay                         1580 tris  (LOD1   715 / LOD2  673)   0.93 x  0.24 x 2.72 m  hulls: 1
Sign_Yield                             612 tris  (LOD1   393 / LOD2  373)   0.85 x  0.24 x 2.66 m  hulls: 1

License: see LICENSE.txt (plus OFL.txt for Overpass sign lettering).
Questions or problems: contact through the store page.
