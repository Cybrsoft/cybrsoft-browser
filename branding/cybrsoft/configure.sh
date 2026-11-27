# Cybrsoft branding — configure fragment
# Sourced by the Firefox build system when --with-branding points here.
# Defines the user-visible product identity. Mirrors the shape of upstream's
# browser/branding/*/configure.sh.

# Parsed by mozbuild's confvars parser: KEY=value, no spaces around '=',
# no duplicate keys. Keys that aren't configure options are silently ignored,
# so only real options belong here.
#
# NOTE: MOZ_APP_VENDOR can NOT be set here — browser/moz.configure
# imply_option()s it and an explicit value conflicts. It is set by
# patches/0001-app-vendor-cybrsoft.patch instead.

MOZ_APP_DISPLAYNAME="Cybrsoft Browser"
MOZ_APP_REMOTINGNAME=cybrsoft-browser

# macOS bundle id suffix (configure prefixes the distribution id).
MOZ_MACBUNDLE_ID=cybrsoftbrowser
