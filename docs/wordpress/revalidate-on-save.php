<?php
/**
 * Plugin Name: World of Winfield — refresh site on save
 * Description: Tells worldofwinfield.co.uk to re-render a post (and the pages that list it) when it
 *              is published, edited, unpublished or trashed, so changes show straight away.
 *
 * Install: save this file as wp-content/mu-plugins/wow-revalidate.php (create the mu-plugins folder
 * if it doesn't exist). Must-use plugins load automatically; there is nothing to activate.
 *
 * Then add the secret to wp-config.php, above the "That's all, stop editing!" line, using the same
 * value as the REVALIDATE_SECRET environment variable on the site:
 *   define( 'WOW_REVALIDATE_SECRET', 'paste-the-secret-here' );
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

const WOW_REVALIDATE_URL = 'https://www.worldofwinfield.co.uk/api/revalidate';

add_action(
	'transition_post_status',
	function ( $new_status, $old_status, $post ) {
		if ( 'post' !== $post->post_type || ! defined( 'WOW_REVALIDATE_SECRET' ) ) {
			return;
		}
		// Only a post that is, or was, public changes what visitors see.
		if ( 'publish' !== $new_status && 'publish' !== $old_status ) {
			return;
		}
		if ( wp_is_post_revision( $post ) || wp_is_post_autosave( $post ) ) {
			return;
		}

		$tags = wp_get_post_tags( $post->ID, array( 'fields' => 'slugs' ) );
		// WordPress renames trashed posts to "slug__trashed"; refresh the original address.
		$slug = preg_replace( '/__trashed$/', '', $post->post_name );

		wp_remote_post(
			WOW_REVALIDATE_URL,
			array(
				'blocking' => false,
				'timeout'  => 5,
				'headers'  => array(
					'Content-Type'        => 'application/json',
					'x-revalidate-secret' => WOW_REVALIDATE_SECRET,
				),
				'body'     => wp_json_encode(
					array(
						'slug' => $slug,
						'tags' => is_array( $tags ) ? $tags : array(),
					)
				),
			)
		);
	},
	10,
	3
);
