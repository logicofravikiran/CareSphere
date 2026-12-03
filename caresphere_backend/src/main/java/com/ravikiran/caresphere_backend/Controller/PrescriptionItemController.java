package com.ravikiran.caresphere_backend.Controller;

import com.ravikiran.caresphere_backend.Model.PrescriptionItem;
import com.ravikiran.caresphere_backend.Service.PrescriptionItemService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class PrescriptionItemController {

    @Autowired
    private PrescriptionItemService prescriptionItemService;

    @GetMapping("/prescription-items/{id}")
    public PrescriptionItem findPrescriptionItemById (@PathVariable Integer id) {
        return prescriptionItemService.findPrescritionItemById(id);
    }

    @GetMapping("/prescription-items")
    public List<PrescriptionItem> findAllPrescrtionItems() {
        return prescriptionItemService.findAllPrescriptionItems();
    }
}
