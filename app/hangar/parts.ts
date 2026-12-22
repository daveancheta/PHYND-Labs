export const modes = ["Exterior", "Cutaway", "Transparent", "Exploded", "Electrical"] as const;
export type Mode = typeof modes[number];

export const parts = {
  link: ["Satellite link", "The antenna connects the aircraft with a remote crew beyond direct radio range."],
  avionics: ["Avionics", "Flight computers process sensor inputs and control the aircraft. The MQ-9A uses triple-redundant avionics."],
  radar: ["Radar payload", "The optional Lynx radar uses radio waves to image the ground through cloud cover."],
  fuel: ["Fuel storage", "Fuel tanks supply the turboprop during long flights. This model represents the system with one tank."],
  engine: ["Turboprop", "A Honeywell TPE331-10 drives the rear propeller through a reduction gearbox."],
  sensor: ["Sensor turret", "A rotating housing carries daylight and infrared cameras beneath the nose."],
  prop: ["Propeller", "The rear-mounted propeller pushes the aircraft forward."],
  shell: ["Fuselage", "The outer skin gives the aircraft its streamlined profile and encloses its systems."],
  left: ["Left wing", "The long, narrow wing produces lift. Hinged surfaces along its trailing edge control roll and lift."],
  right: ["Right wing", "The opposite wing balances lift across the aircraft. The pylons below it carry external equipment."],
  tail: ["Tail surfaces", "The inclined tail surfaces help control pitch and yaw. A lower fin adds stability."],
  gear: ["Landing gear", "The nose wheel and two main wheels support the aircraft on the ground."],
  aerials: ["Aerials", "Small external antennas project above and below the airframe."],
} as const;
export type Part = keyof typeof parts;

export const panelNames=["Nose","Avionics","Radar","Tank","Engine"];
export const partIds=Object.keys(parts) as Part[];
export const systems:Record<Part,string>={
  link:"Communications",avionics:"Flight control",radar:"Sensors",sensor:"Sensors",
  engine:"Propulsion",prop:"Propulsion",fuel:"Fuel system",shell:"Airframe",
  left:"Airframe",right:"Airframe",tail:"Airframe",gear:"Ground support",aerials:"Communications",
};
export const branches=["All","Avionics","Sensors","Link"] as const;
export type Branch=typeof branches[number];
export type Hit=Part|number;
