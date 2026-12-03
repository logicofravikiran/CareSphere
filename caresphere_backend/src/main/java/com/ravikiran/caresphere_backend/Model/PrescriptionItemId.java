
package com.ravikiran.caresphere_backend.Model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.Data;

import java.io.Serializable;

@Data
@Embeddable
public class PrescriptionItemId implements Serializable {

    @Column(name = "PRESCRIPTION_ID")
    private Long prescription_id;

    @Column(name = "ITEM_NO")
    private Integer item_no;
}
