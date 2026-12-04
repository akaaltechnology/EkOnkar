/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, isUserVerified } from "./firebase";
import { Certificate } from "../utils/courses";
import { isMainProfile } from "../utils/familyProfiles";

/**
 * Online certificate registry (Firestore `certificates/{id}`).
 * A certificate earned while signed in to a verified account is recorded once
 * and can never be edited, so a shared link can be checked against it.
 */

export async function registerCertificate(cert: Certificate): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !isUserVerified(user) || !isMainProfile()) return false;
  try {
    await setDoc(doc(db, "certificates", cert.id), {
      id: cert.id,
      uid: user.uid,
      name: cert.name,
      language: cert.language,
      course: cert.course,
      scorePct: cert.scorePct,
      issuedAtMs: cert.issuedAt,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch {
    return false;
  }
}

export type RegistryResult = "registered" | "not-found" | "mismatch" | "unreachable";

export async function lookupCertificate(cert: Certificate): Promise<RegistryResult> {
  try {
    const snap = await getDoc(doc(db, "certificates", cert.id));
    if (!snap.exists()) return "not-found";
    const d = snap.data();
    return d.name === cert.name && d.scorePct === cert.scorePct && d.issuedAtMs === cert.issuedAt
      ? "registered"
      : "mismatch";
  } catch {
    return "unreachable";
  }
}
