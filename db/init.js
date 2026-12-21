// Run once:  npm run init-db
// Creates tables, seeds tips, and creates a demo admin + demo user.
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('./index');

const tips = [
  ['Use a surge protector for sensitive electronics', 'Surge Protection',
   'Plug TVs, laptops and routers into a surge protector, not directly into the wall. Voltage spikes when power returns are a common cause of damaged devices. Unplug expensive equipment during heavy storms.'],
  ['Wait a few minutes before switching appliances back on', 'Surge Protection',
   'When power returns, wait 3-5 minutes before turning on fridges, ACs and TVs. Early restoration is often unstable and can damage compressors.'],
  ['Manage your appliance load', 'Load Management',
   'Avoid running iron, kettle, water heater and microwave at the same time on an inverter or generator. Add up the wattage of what you plan to run and stay under 80% of capacity.'],
  ['Prioritise essential loads during an outage', 'Load Management',
   'Keep lights (LED), phone chargers, router and fan on backup. Leave high-draw items like heaters and irons for when grid power is stable.'],
  ['Battery care for inverters', 'Battery Care',
   'Keep lead-acid batteries in a cool, ventilated place, top up distilled water if they are flooded type, and avoid discharging below 50%. Clean terminals regularly.'],
  ['Power bank basics', 'Battery Care',
   'Charge your power bank fully before expected outages, do not leave it in a hot car, and use a quality cable to charge faster and safer.'],
  ['Generator safety', 'Safety',
   'Never run a generator indoors or near windows: carbon monoxide is deadly. Refuel only when it is off and cool, and store fuel away from the living area.'],
  ['Save electricity at home', 'Energy Saving',
   'Switch to LED bulbs, unplug idle chargers, set fridge to a moderate setting and defrost regularly, and use natural light and ventilation where possible.'],
  ['Plan study and work around outage patterns', 'Planning',
   'Check recent reports for your area to spot patterns. Do heavy computer work in stable hours and keep laptops and phones charged before usual outage windows.'],
  ['Solar starter guide', 'Energy Saving',
   'A small solar kit (panel, charge controller, battery, inverter) can run lights, fans and phone charging. Size it by adding up daily watt-hours, and buy a proper charge controller.'],
];

(async () => {
  try {
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(schema);

    const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM tips');
    if (rows[0].n === 0) {
      for (const t of tips) {
        await pool.query('INSERT INTO tips (title, category, content) VALUES ($1,$2,$3)', t);
      }
      console.log('Seeded tips');
    }

    const adminHash = await bcrypt.hash('admin123', 10);
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role, city, neighborhood, backup_setup)
       VALUES ('Admin', 'admin@gridwatch.com', $1, 'admin', 'Accra', 'East Legon', 'inverter')
       ON CONFLICT (email) DO NOTHING`, [adminHash]);

    const userHash = await bcrypt.hash('password123', 10);
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role, city, neighborhood, backup_setup)
       VALUES ('Test User', 'testuser@example.com', $1, 'user', 'Accra', 'Madina', 'power bank')
       ON CONFLICT (email) DO NOTHING`, [userHash]);

    console.log('Database ready. Admin: admin@gridwatch.com / admin123  |  User: testuser@example.com / password123');
  } catch (err) {
    console.error('Init failed:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
