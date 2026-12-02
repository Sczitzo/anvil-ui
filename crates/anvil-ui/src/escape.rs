//! Safe HTML text and attribute escaping.

/// Escapes special HTML characters so untrusted user strings cannot inject markup.
pub fn escape_html(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for ch in input.chars() {
        match ch {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#x27;"),
            _ => out.push(ch),
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::escape_html;

    #[test]
    fn escapes_xss_payloads() {
        let raw = r#"<script>alert("xss" & 'x')</script>"#;
        let escaped = escape_html(raw);
        assert_eq!(
            escaped,
            "&lt;script&gt;alert(&quot;xss&quot; &amp; &#x27;x&#x27;)&lt;/script&gt;"
        );
    }
}
