import { ImageResponse } from 'next/og';
import { SITE_DESCRIPTION, SITE_NAME } from '@/lib/site';
import { tools } from '@/lib/tools';

export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug: rawSlug } = await context.params;
  const slug = rawSlug.replace(/\.png$/i, '');

  const isHome = slug === 'home';
  const tool = isHome ? null : tools.find((item) => item.slug === slug);

  if (!isHome && !tool) {
    return new Response('Not Found', { status: 404 });
  }

  const accent = tool?.accentHex ?? '#10b981';
  const badge = tool ? `${tool.category} · ${tool.badge}` : `${tools.length} Standalone PWA Tools`;
  const heading = tool ? tool.name : SITE_NAME;
  const subtitle = tool ? tool.description : SITE_DESCRIPTION;
  const glyph = tool ? tool.iconGlyph : 'LW';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 64px',
          backgroundColor: '#090d16',
          backgroundImage: `radial-gradient(circle at 85% 15%, ${accent}33 0%, transparent 50%), radial-gradient(circle at 15% 85%, #10b98122 0%, transparent 45%)`,
          color: '#f8fafc',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <div
              style={{
                width: '68px',
                height: '68px',
                borderRadius: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: `${accent}26`,
                border: `2px solid ${accent}80`,
                color: accent,
                fontSize: glyph.length > 2 ? '24px' : '28px',
                fontWeight: 800,
              }}
            >
              {glyph}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '24px', fontWeight: 700, color: '#e2e8f0' }}>
                {SITE_NAME}
              </span>
              <span style={{ fontSize: '18px', color: '#94a3b8', marginTop: '2px' }}>{badge}</span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              borderRadius: '9999px',
              border: `1px solid ${accent}66`,
              backgroundColor: `${accent}1f`,
              padding: '10px 20px',
              fontSize: '18px',
              fontWeight: 600,
              color: '#ecfdf5',
            }}
          >
            100% Client-Side
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1020px' }}>
          <div
            style={{
              fontSize: heading.length > 26 ? '54px' : '64px',
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: '-0.03em',
              color: '#ffffff',
            }}
          >
            {heading}
          </div>
          <div
            style={{
              fontSize: '26px',
              lineHeight: 1.45,
              color: '#cbd5e1',
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid #1e293b',
            paddingTop: '24px',
            fontSize: '20px',
            color: '#94a3b8',
          }}
        >
          <span>Free · Private · Offline-Ready PWA</span>
          <span style={{ color: accent, fontWeight: 600 }}>No Server Uploads</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800',
      },
    }
  );
}
