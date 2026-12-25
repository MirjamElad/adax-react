// Older React Native engines have neither. Removed before any library is loaded.
delete global.WeakRef;
delete global.FinalizationRegistry;
