package com.ainnovaq.crm.contacthistory;

/**
 * Channel through which a specific contact interaction happened. Looks like
 * Customer.OriginChannel today (same 4 values), but it is a separate type on
 * purpose: this answers "how was THIS contact made", not "how did this
 * customer originally come to us" - the two can diverge over time, and each
 * module should own its own vocabulary.
 */
public enum ContactChannel {
    IN_PERSON,
    PHONE_CALL,
    WHATSAPP,
    WEB
}
