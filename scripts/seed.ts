import { connectDb } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { Gym } from "@/models/Gym";
import { User } from "@/models/User";
import { MembershipPlan } from "@/models/MembershipPlan";

async function seed() {
  await connectDb();
  const ownerEmail = process.env.OWNER_EMAIL;
  const ownerPassword = process.env.OWNER_INITIAL_PASSWORD;
  const trialEmail = process.env.TRIAL_EMAIL;
  const trialPassword = process.env.TRIAL_INITIAL_PASSWORD;
  if (!ownerEmail || !ownerPassword || !trialEmail || !trialPassword) throw new Error("Owner and Trial credentials must be configured in environment variables");

  const gym = await Gym.findOneAndUpdate({ slug: "ourgym-main" }, { $setOnInsert: { name: "OURGYM Main", slug: "ourgym-main", status: "ACTIVE" } }, { upsert: true, new: true });
  await User.findOneAndUpdate({ gymId: gym._id, email: ownerEmail.toLowerCase() }, { $setOnInsert: { gymId: gym._id, name: "Abdullah Owner", email: ownerEmail.toLowerCase(), passwordHash: await hashPassword(ownerPassword), role: "OWNER", mustChangePassword: true } }, { upsert: true });
  const trialGym = await Gym.findOneAndUpdate({ slug: "ourgym-demo" }, { $setOnInsert: { name: "OURGYM Demo", slug: "ourgym-demo", status: "TRIAL" } }, { upsert: true, new: true });
  await User.findOneAndUpdate({ gymId: trialGym._id, email: trialEmail.toLowerCase() }, { $setOnInsert: { gymId: trialGym._id, name: "Trial Demo", email: trialEmail.toLowerCase(), passwordHash: await hashPassword(trialPassword), role: "TRIAL", mustChangePassword: true } }, { upsert: true });
  const plans = [{ name: "Starter", durationDays: 30, price: 3500 }, { name: "Premium", durationDays: 90, price: 9000 }, { name: "Elite", durationDays: 365, price: 30000 }];
  for (const plan of plans) await MembershipPlan.updateOne({ gymId: gym._id, name: plan.name }, { $setOnInsert: { ...plan, gymId: gym._id, currency: "PKR" } }, { upsert: true });
  console.log("OURGYM seed completed");
  await import("mongoose").then(({ default: mongoose }) => mongoose.disconnect());
}

seed().catch((error) => { console.error(error); process.exit(1); });
