# Combate en equipo · plan de implementación (ejecutado)

**Spec:** `docs/superpowers/specs/2026-12-10-combate-en-equipo-design.md` · **Versión:** 3.16.0

Cada tarea se hizo con TDD: primero la prueba en rojo (`tools/pt_team.json`, con 2 navegadores y el servidor real) y después el código.

| # | Tarea | Archivos | Pruebas |
|---|---|---|---|
| 1 | Volver al valle con el grupo (evento `vv`, solo el anfitrión, aviso de 5 s) | `src/x_party.js`, `src/logic_b.js` (pausa) | `lead_can_return`, `member_cannot_return`, `return_notice_B`, `group_return_A/B` |
| 2 | Ataque coordinado y contador COMBO DE GRUPO (anfitrión; `CO.hitBy` identifica al atacante) | `src/x_team.js`, `src/logic_a.js` (`hurtEnemy`), `src/x_onco.js` | `dummies_mirrored`, `coordinated_hit`, `sync_shared` |
| 3 | Remate en equipo (aturdido replicado con el bit 64 y `e.stunBy`) | `src/x_combat.js`, `src/x_onco.js`, `src/x_team.js` | `stun_mirrored`, `team_remate` |
| 4 | Formación (−10 % de daño acumulado y +30 % de energía) y reparto de objetivos | `src/x_team.js`, `src/logic_a.js`, `src/x_coop.js` | `formation_on`, `formation_off` |
| 5 | SINCRONÍA, llamada y unión (B / LT+RT / botón EQUIPO), lanzamiento por el anfitrión | `src/x_team.js`, `src/x_onco.js`, `src/x_touch.js` | `sync_full_seen`, `call_seen`, `call_no_join`, `no_combo_alone` |
| 6 | Cinemáticas de dúo y de cuarteto (coreografía, engranaje de oro, runa, rayos, pilar, cámara con la vista más despejada) y daño en el impacto | `src/x_team.js`, `src/x_online.js` (`R.cine`), `src/x_plus.js` (`tcSync`) | `duo_cine_A/B`, `duo_end_A/B`, `duo_damage`, `positions_restored`, `quartet_cine`, `quartet_end`; trío real con 3 navegadores (`trio_cine_B`, `trio_end_A/C`) |
| 7 | Regresiones, versión, firma y publicación | — | `pt_lobby`, `pt_story`, `pt_world`, `pt_quest`, `pt_review`, `pt_late`, `co4`, `pv`, `z5` |
